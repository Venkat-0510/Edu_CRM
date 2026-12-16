import { BadRequestException } from '@nestjs/common';
import {
  CreateWhatsAppTemplateDto,
  MetaComponentPayload,
  MetaTemplatePayload,
  TemplateButtonInput,
  HeaderFormat,
  ButtonType,
} from '../dto/whatsapp-template.dto';

export class WhatsAppTemplateBuilderHelper {
  /**
   * Validates and normalizes template name to lowercase_snake_case.
   */
  static normalizeName(rawName: string): string {
    if (!rawName || !rawName.trim()) {
      throw new BadRequestException('Template name is required.');
    }
    const clean = rawName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    if (!/^[a-z0-9_]+$/.test(clean)) {
      throw new BadRequestException('Template name can only contain lowercase letters, numbers, and underscores.');
    }
    if (clean.length > 512) {
      throw new BadRequestException('Template name cannot exceed 512 characters.');
    }
    return clean;
  }

  /**
   * Extracts and validates variable tags like {{1}}, {{2}} from body text.
   */
  static extractVariables(text: string): number[] {
    const regex = /\{\{(\d+)\}\}/g;
    const matches: number[] = [];
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.push(parseInt(match[1], 10));
    }
    return matches;
  }

  /**
   * Validates sequential variable numbering: {{1}}, {{2}}, ...
   */
  static validateVariables(varNumbers: number[]): void {
    if (varNumbers.length === 0) return;
    const uniqueSorted = Array.from(new Set(varNumbers)).sort((a, b) => a - b);
    for (let i = 0; i < uniqueSorted.length; i++) {
      if (uniqueSorted[i] !== i + 1) {
        throw new BadRequestException(
          `Template variables must be sequential numbers starting from {{1}} with no missing indices. Found {{${uniqueSorted[i]}}}, expected {{${i + 1}}}.`
        );
      }
    }
  }

  /**
   * Builds compliant Meta Cloud API components array and validates all constraints.
   */
  static buildMetaPayload(dto: CreateWhatsAppTemplateDto): MetaTemplatePayload {
    const cleanName = this.normalizeName(dto.name);
    const category = (dto.category || 'UTILITY').toUpperCase().trim();
    if (!['UTILITY', 'MARKETING', 'AUTHENTICATION'].includes(category)) {
      throw new BadRequestException(`Invalid category "${category}". Must be UTILITY, MARKETING, or AUTHENTICATION.`);
    }

    const language = (dto.language || 'en').trim();

    // 1. Resolve Body
    let bodyText = '';
    let bodySampleValues: string[] = [];

    if (typeof dto.body === 'string') {
      bodyText = dto.body.trim();
    } else if (dto.body && typeof dto.body.text === 'string') {
      bodyText = dto.body.text.trim();
      if (Array.isArray(dto.body.sampleValues)) {
        bodySampleValues = dto.body.sampleValues;
      }
    } else if (dto.bodyText) {
      bodyText = dto.bodyText.trim();
    }

    if (!bodyText) {
      throw new BadRequestException('Body text is required for WhatsApp templates.');
    }

    if (bodyText.length > 1024) {
      throw new BadRequestException(`Body text exceeds Meta limit of 1024 characters (current: ${bodyText.length}).`);
    }

    const bodyVarNumbers = this.extractVariables(bodyText);
    this.validateVariables(bodyVarNumbers);
    const uniqueBodyVars = Array.from(new Set(bodyVarNumbers));

    // Resolve sample values for body variables
    const sampleMap: Record<string, string> = {};
    if (dto.sampleValues) {
      if (Array.isArray(dto.sampleValues)) {
        dto.sampleValues.forEach((val, idx) => {
          sampleMap[String(idx + 1)] = val;
        });
      } else {
        Object.assign(sampleMap, dto.sampleValues);
      }
    }
    if (dto.variables && Array.isArray(dto.variables)) {
      dto.variables.forEach((val, idx) => {
        if (!sampleMap[String(idx + 1)]) {
          sampleMap[String(idx + 1)] = val;
        }
      });
    }

    const finalBodySamples: string[] = uniqueBodyVars.map((varNum) => {
      const idx = varNum - 1;
      return (
        sampleMap[String(varNum)] ||
        bodySampleValues[idx] ||
        (dto.variables && dto.variables[idx]) ||
        `Sample ${varNum}`
      );
    });

    const bodyComponent: MetaComponentPayload = {
      type: 'BODY',
      text: bodyText,
    };
    if (uniqueBodyVars.length > 0) {
      bodyComponent.example = {
        body_text: [finalBodySamples],
      };
    }

    const components: MetaComponentPayload[] = [];

    // 2. Resolve Header (Optional)
    let headerInput: any = dto.header || dto.mediaHeader;
    if (headerInput) {
      const rawFormat = headerInput.format || headerInput.type;
      if (rawFormat && rawFormat !== 'NONE') {
        const format = String(rawFormat).toUpperCase();
        headerInput = {
          format,
          type: format,
          url: headerInput.url,
          filename: headerInput.filename,
          text: headerInput.text,
          sampleText: headerInput.sampleText,
          headerHandle: headerInput.headerHandle,
        };
      } else {
        headerInput = null;
      }
    }

    if (headerInput && headerInput.format && headerInput.format !== ('NONE' as any)) {
      const formatUpper = String(headerInput.format).toUpperCase();
      if (!['TEXT', 'IMAGE', 'VIDEO', 'DOCUMENT'].includes(formatUpper)) {
        throw new BadRequestException(`Invalid header format "${formatUpper}". Supported: TEXT, IMAGE, VIDEO, DOCUMENT.`);
      }

      if (formatUpper === 'TEXT') {
        const text = (headerInput.text || '').trim();
        if (!text) {
          throw new BadRequestException('Header text cannot be empty when format is TEXT.');
        }
        if (text.length > 60) {
          throw new BadRequestException(`Header text cannot exceed 60 characters (current: ${text.length}).`);
        }
        const headerVars = this.extractVariables(text);
        if (headerVars.length > 1) {
          throw new BadRequestException('Header text can contain at most one variable {{1}}.');
        }
        if (headerVars.length === 1 && headerVars[0] !== 1) {
          throw new BadRequestException('Header variable must be {{1}}.');
        }

        const headerComp: MetaComponentPayload = {
          type: 'HEADER',
          format: 'TEXT',
          text,
        };
        if (headerVars.length === 1) {
          const sample = headerInput.sampleText || sampleMap['header_1'] || 'Important Announcement';
          headerComp.example = {
            header_text: [sample],
          };
        }
        components.push(headerComp);
      } else {
        // Media format (IMAGE, VIDEO, DOCUMENT)
        const headerComp: MetaComponentPayload = {
          type: 'HEADER',
          format: formatUpper as any,
        };
        const handle = headerInput.headerHandle || headerInput.url || sampleMediaHandles[formatUpper];
        if (handle) {
          headerComp.example = {
            header_handle: [handle],
          };
        }
        components.push(headerComp);
      }
    }

    // Add Body after Header
    components.push(bodyComponent);

    // 3. Resolve Footer (Optional)
    let footerText = '';
    if (typeof dto.footer === 'string') {
      footerText = dto.footer.trim();
    } else if (dto.footer && typeof dto.footer.text === 'string') {
      footerText = dto.footer.text.trim();
    } else if (dto.footerText) {
      footerText = dto.footerText.trim();
    }

    if (footerText) {
      if (footerText.length > 60) {
        throw new BadRequestException(`Footer text cannot exceed 60 characters (current: ${footerText.length}).`);
      }
      if (this.extractVariables(footerText).length > 0) {
        throw new BadRequestException('Footer text cannot contain variables.');
      }
      components.push({
        type: 'FOOTER',
        text: footerText,
      });
    }

    // 4. Resolve Buttons (Optional)
    let rawButtons: TemplateButtonInput[] = [];
    if (dto.buttons) {
      if (Array.isArray(dto.buttons)) {
        rawButtons = dto.buttons;
      } else if (dto.buttons.buttons && Array.isArray(dto.buttons.buttons)) {
        rawButtons = dto.buttons.buttons;
      }
    }

    const filteredButtons = rawButtons.filter((b) => b && b.text && b.text.trim());
    if (filteredButtons.length > 0) {
      const hasQuickReply = filteredButtons.some((b) => b.type === 'QUICK_REPLY');
      const hasCta = filteredButtons.some((b) => b.type === 'URL' || b.type === 'PHONE_NUMBER');

      if (hasQuickReply && hasCta) {
        throw new BadRequestException(
          'Meta WhatsApp templates do not allow mixing Quick Reply and Call-to-Action (URL / Phone) buttons.'
        );
      }

      if (hasQuickReply) {
        if (filteredButtons.length > 3) {
          throw new BadRequestException(`Meta allows at most 3 Quick Reply buttons (received: ${filteredButtons.length}).`);
        }
        const buttonsPayload: any[] = [];
        for (const btn of filteredButtons) {
          const btnText = btn.text.trim();
          if (btnText.length > 25) {
            throw new BadRequestException(`Button text "${btnText}" exceeds Meta limit of 25 characters.`);
          }
          buttonsPayload.push({
            type: 'QUICK_REPLY',
            text: btnText,
          });
        }
        components.push({
          type: 'BUTTONS',
          buttons: buttonsPayload,
        });
      } else if (hasCta) {
        if (filteredButtons.length > 2) {
          throw new BadRequestException(`Meta allows at most 2 Call-to-Action buttons (received: ${filteredButtons.length}).`);
        }
        const phoneCount = filteredButtons.filter((b) => b.type === 'PHONE_NUMBER').length;
        if (phoneCount > 1) {
          throw new BadRequestException('Meta allows at most 1 Phone Number button.');
        }

        const buttonsPayload: any[] = [];
        for (const btn of filteredButtons) {
          const btnText = btn.text.trim();
          if (btnText.length > 25) {
            throw new BadRequestException(`Button text "${btnText}" exceeds Meta limit of 25 characters.`);
          }
          if (btn.type === 'PHONE_NUMBER') {
            const phone = (btn.phone || '').trim();
            if (!phone) {
              throw new BadRequestException(`Phone number is required for button "${btnText}".`);
            }
            buttonsPayload.push({
              type: 'PHONE_NUMBER',
              text: btnText,
              phone_number: phone,
            });
          } else if (btn.type === 'URL') {
            const url = (btn.url || '').trim();
            if (!url) {
              throw new BadRequestException(`URL is required for button "${btnText}".`);
            }
            buttonsPayload.push({
              type: 'URL',
              text: btnText,
              url,
            });
          }
        }
        components.push({
          type: 'BUTTONS',
          buttons: buttonsPayload,
        });
      }
    }

    return {
      name: cleanName,
      category,
      language,
      components,
    };
  }
}

const sampleMediaHandles: Record<string, string> = {
  IMAGE: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80',
  VIDEO: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  DOCUMENT: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
};

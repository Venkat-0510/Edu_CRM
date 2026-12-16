import { BadRequestException } from '@nestjs/common';
import { WhatsAppTemplateBuilderHelper } from '../services/whatsapp-template-builder.helper';
import { CreateWhatsAppTemplateDto } from '../dto/whatsapp-template.dto';

describe('WhatsAppTemplateBuilderHelper & Dynamic Component Builder Suite', () => {
  describe('1. Name Normalization & Validation', () => {
    it('should normalize template name to lowercase_snake_case', () => {
      const clean = WhatsAppTemplateBuilderHelper.normalizeName('Admission Confirmation');
      expect(clean).toBe('admission_confirmation');
    });

    it('should throw BadRequestException for empty or whitespace name', () => {
      expect(() => WhatsAppTemplateBuilderHelper.normalizeName('')).toThrow(BadRequestException);
      expect(() => WhatsAppTemplateBuilderHelper.normalizeName('   ')).toThrow(BadRequestException);
    });

    it('should accept valid snake_case names', () => {
      expect(WhatsAppTemplateBuilderHelper.normalizeName('admission_confirmation_2026')).toBe('admission_confirmation_2026');
    });
  });

  describe('2. Variable Extraction and Sequential Validation', () => {
    it('should extract variables correctly', () => {
      const vars = WhatsAppTemplateBuilderHelper.extractVariables('Hi {{1}}, welcome to {{2}} at {{3}}!');
      expect(vars).toEqual([1, 2, 3]);
    });

    it('should succeed on valid sequential variables', () => {
      expect(() => WhatsAppTemplateBuilderHelper.validateVariables([1, 2, 3])).not.toThrow();
    });

    it('should reject non-sequential variables (gap)', () => {
      expect(() => WhatsAppTemplateBuilderHelper.validateVariables([1, 3])).toThrow(BadRequestException);
    });

    it('should reject variables not starting at 1', () => {
      expect(() => WhatsAppTemplateBuilderHelper.validateVariables([2, 3])).toThrow(BadRequestException);
    });
  });

  describe('3. Dynamic Component Payload Generation - Mockup Template', () => {
    it('should build exact Meta payload for admission_confirmation mockup', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'admission_confirmation',
        category: 'UTILITY',
        language: 'en',
        description: 'Used to confirm student admission after successful payment.',
        header: {
          format: 'IMAGE',
          url: 'http://localhost:3001/uploads/whatsapp/vtech_header.png',
          filename: 'vtech_header.png',
        },
        body: {
          text: 'Hi {{1}},\nYour admission for {{2}} has been confirmed.\nPlease complete the next steps to get started.',
          sampleValues: ['Venkat', 'BCA'],
        },
        footer: {
          text: 'For any help, reply to this message.',
        },
        buttons: {
          type: 'QUICK_REPLY',
          buttons: [
            { type: 'QUICK_REPLY', text: 'View Course Details' },
            { type: 'QUICK_REPLY', text: 'Contact Counselor' },
          ],
        },
      };

      const payload = WhatsAppTemplateBuilderHelper.buildMetaPayload(dto);

      expect(payload.name).toBe('admission_confirmation');
      expect(payload.category).toBe('UTILITY');
      expect(payload.language).toBe('en');
      expect(payload.components).toHaveLength(4);

      // Header component
      expect(payload.components[0]).toEqual({
        type: 'HEADER',
        format: 'IMAGE',
        example: {
          header_handle: ['http://localhost:3001/uploads/whatsapp/vtech_header.png'],
        },
      });

      // Body component
      expect(payload.components[1]).toEqual({
        type: 'BODY',
        text: 'Hi {{1}},\nYour admission for {{2}} has been confirmed.\nPlease complete the next steps to get started.',
        example: {
          body_text: [['Venkat', 'BCA']],
        },
      });

      // Footer component
      expect(payload.components[2]).toEqual({
        type: 'FOOTER',
        text: 'For any help, reply to this message.',
      });

      // Buttons component
      expect(payload.components[3]).toEqual({
        type: 'BUTTONS',
        buttons: [
          { type: 'QUICK_REPLY', text: 'View Course Details' },
          { type: 'QUICK_REPLY', text: 'Contact Counselor' },
        ],
      });
    });
  });

  describe('4. Text Header and Call to Action Button Validation', () => {
    it('should support text header with 1 variable {{1}}', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'urgent_notice',
        category: 'UTILITY',
        language: 'en',
        header: {
          format: 'TEXT',
          text: 'Notice for {{1}}',
          sampleText: 'Semester Exams',
        },
        body: 'Please find details below.',
      };

      const payload = WhatsAppTemplateBuilderHelper.buildMetaPayload(dto);
      expect(payload.components[0]).toEqual({
        type: 'HEADER',
        format: 'TEXT',
        text: 'Notice for {{1}}',
        example: {
          header_text: ['Semester Exams'],
        },
      });
    });

    it('should reject text header with more than 1 variable', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'invalid_header',
        category: 'UTILITY',
        language: 'en',
        header: {
          format: 'TEXT',
          text: 'Notice for {{1}} and {{2}}',
        },
        body: 'Body text',
      };
      expect(() => WhatsAppTemplateBuilderHelper.buildMetaPayload(dto)).toThrow(BadRequestException);
    });

    it('should support Call-to-Action buttons (URL and Phone Number)', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'cta_orientation',
        category: 'MARKETING',
        language: 'en',
        body: 'Join our orientation program.',
        buttons: {
          type: 'CALL_TO_ACTION',
          buttons: [
            { type: 'URL', text: 'Visit Website', url: 'https://vtech.edu' },
            { type: 'PHONE_NUMBER', text: 'Call Us', phone: '+919876543210' },
          ],
        },
      };

      const payload = WhatsAppTemplateBuilderHelper.buildMetaPayload(dto);
      const btnComp = payload.components.find((c) => c.type === 'BUTTONS');
      expect(btnComp).toBeDefined();
      expect(btnComp?.buttons).toHaveLength(2);
      expect(btnComp?.buttons?.[0]).toEqual({
        type: 'URL',
        text: 'Visit Website',
        url: 'https://vtech.edu',
      });
      expect(btnComp?.buttons?.[1]).toEqual({
        type: 'PHONE_NUMBER',
        text: 'Call Us',
        phone_number: '+919876543210',
      });
    });

    it('should reject mixing Quick Reply and Call to Action buttons', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'mixed_buttons',
        category: 'UTILITY',
        language: 'en',
        body: 'Check options.',
        buttons: [
          { type: 'QUICK_REPLY', text: 'Yes' },
          { type: 'URL', text: 'Details', url: 'https://vtech.edu' },
        ],
      };
      expect(() => WhatsAppTemplateBuilderHelper.buildMetaPayload(dto)).toThrow(BadRequestException);
    });

    it('should reject more than 3 quick reply buttons', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'too_many_buttons',
        category: 'UTILITY',
        language: 'en',
        body: 'Options.',
        buttons: [
          { type: 'QUICK_REPLY', text: 'One' },
          { type: 'QUICK_REPLY', text: 'Two' },
          { type: 'QUICK_REPLY', text: 'Three' },
          { type: 'QUICK_REPLY', text: 'Four' },
        ],
      };
      expect(() => WhatsAppTemplateBuilderHelper.buildMetaPayload(dto)).toThrow(BadRequestException);
    });

    it('should reject button text longer than 25 chars', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'long_button_text',
        category: 'UTILITY',
        language: 'en',
        body: 'Hello',
        buttons: [{ type: 'QUICK_REPLY', text: 'This button text is far too long for Meta limits' }],
      };
      expect(() => WhatsAppTemplateBuilderHelper.buildMetaPayload(dto)).toThrow(BadRequestException);
    });

    it('should reject footer longer than 60 chars', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'long_footer',
        category: 'UTILITY',
        language: 'en',
        body: 'Hello',
        footer: 'This is a footer that exceeds the strict sixty character limit set by Meta APIs.',
      };
      expect(() => WhatsAppTemplateBuilderHelper.buildMetaPayload(dto)).toThrow(BadRequestException);
    });

    it('should reject variables in footer', () => {
      const dto: CreateWhatsAppTemplateDto = {
        name: 'var_footer',
        category: 'UTILITY',
        language: 'en',
        body: 'Hello',
        footer: 'Footer with {{1}}',
      };
      expect(() => WhatsAppTemplateBuilderHelper.buildMetaPayload(dto)).toThrow(BadRequestException);
    });
  });
});

import { PartialType } from '@nestjs/swagger';
import { CreatePermissionTemplateDto } from './create-permission-template.dto';

export class UpdatePermissionTemplateDto extends PartialType(CreatePermissionTemplateDto) {}

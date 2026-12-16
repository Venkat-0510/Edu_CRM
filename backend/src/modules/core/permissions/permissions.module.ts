import { Global, Module } from '@nestjs/common';
import { SystemModulesController } from './controllers/system-modules.controller';
import { PermissionsController } from './controllers/permissions.controller';
import { PermissionTemplatesController } from './controllers/permission-templates.controller';
import { PermissionsService } from './services/permissions.service';
import { EffectivePermissionsService } from './services/effective-permissions.service';
import { SystemModulesRepository } from './repositories/system-modules.repository';
import { PermissionsRepository } from './repositories/permissions.repository';
import { PermissionTemplatesRepository } from './repositories/permission-templates.repository';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

@Global()
@Module({
  controllers: [
    SystemModulesController,
    PermissionsController,
    PermissionTemplatesController,
  ],
  providers: [
    PermissionsService,
    EffectivePermissionsService,
    PermissionsGuard,
    SystemModulesRepository,
    PermissionsRepository,
    PermissionTemplatesRepository,
  ],
  exports: [
    PermissionsService,
    EffectivePermissionsService,
    PermissionsGuard,
    SystemModulesRepository,
    PermissionsRepository,
    PermissionTemplatesRepository,
  ],
})
export class PermissionsModule {}

export { apply, inject, name } from './host/index.ts';
export type * from './shared/types.ts';
export { BUILTIN_TEMPLATES, GBT9704_TEMPLATE, ACADEMIC_TEMPLATE, BUSINESS_TEMPLATE } from './ooxml/templates.ts';
export { inspectDocxBuffer, extractTemplateFromDocx } from './ooxml/gbt9704-rules.ts';
export { applyDocxFixesAndEdits } from './ooxml/gbt9704-fixer.ts';

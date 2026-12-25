/**
 * Cardiology Helper — Module Registry
 *
 * To add a new clinical module in a future conversation:
 *   1. Create `modules/<your-module>/engine.js`, `ui.js`, and `<your-module>.test.mjs`
 *   2. Import its module definition here and add it to `MODULES`
 *   3. Run `npm test && npm run build`
 */

import { diastolicModule } from './diastolic/ui.js';
import { exerciseCapacityModule } from './exercise-capacity/ui.js';
import { myocardialBloodFlowModule } from './myocardial-blood-flow/ui.js';

export const MODULES = [
  diastolicModule,
  exerciseCapacityModule,
  myocardialBloodFlowModule,
];

export const PLANNED_MODULES = [
  {
    id: 'valve-disease',
    title: 'Valvular Heart Disease',
    category: 'Echocardiography',
    description: 'AS severity & discordance, MR EROA/regurgitant volume, AR/TR grading per ASE/ACC/AHA.',
  },
  {
    id: 'chamber-quant',
    title: 'Chamber Quantification',
    category: 'Echocardiography',
    description: 'BSA-indexed LV/LA/RV volumes, LV mass & RWT geometry, aortic root Z-scores.',
  },
  {
    id: 'cpet',
    title: 'CPET Interpreter',
    category: 'Exercise & Heart Failure',
    description: 'Peak VO₂, Weber class, VE/VCO₂ slope, RER, O₂ pulse & transplant thresholds.',
  },
];

export function getModuleById(id) {
  return MODULES.find((m) => m.id === id) || null;
}

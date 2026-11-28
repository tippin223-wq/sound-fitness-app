import {movementPickerIcons} from './movementPickerIcons';
import {exerciseAnatomyRegionVisuals} from '@/lib/anatomy/exerciseAnatomyColors';
export const exercisePickerGroupIcons:Record<string,string>={'Lower Body Compound':'core-squat','Lower Body Isolation':'core-knee-extension','Upper Push':'core-chest-press','Upper Pull':'core-row','Arm Isolation':'core-curl','Core':'core-anti-extension','Athletic':'core-sprint','Cardio':'core-sprint','Recovery':'core-breathing-bracing','Mobility':'core-mobility','Cervical Isolation':'core-neck-rotation','Integrated':'core-integrated-movement'};
export const exercisePickerColor=(group:string)=>exerciseAnatomyRegionVisuals[group]?.selectedFill||({'Cardio':'#fb7185','Recovery':'#34d399','Mobility':'#2dd4bf','Cervical Isolation':'#7dd3fc','Integrated':'#facc15'}[group]||'#c4b5fd');
export const exercisePickerGroupIcon=(group:string)=>movementPickerIcons[exercisePickerGroupIcons[group]||group]||movementPickerIcons.all;

export type ExerciseLibrarySection = 'Strength' | 'Cardio' | 'Mobility' | 'Recovery';
export type ExercisePickerScope = ExerciseLibrarySection | 'Athletic';
type Entry={id:string;name:string;pattern?:string;goal?:string;librarySection?:ExerciseLibrarySection};
export function exerciseLibrarySection(entry:Entry):ExerciseLibrarySection {
 if(entry.librarySection)return entry.librarySection;
 if(entry.id.startsWith('recovery-')||/foam roll|self.massage|relaxed breathing/i.test(entry.name))return 'Recovery';
 if(entry.id.startsWith('mobility-')||/mobility|stretch|ankle circles|cat.cow/i.test(`${entry.pattern} ${entry.name}`))return 'Mobility';
 if(/^(walking|incline-walking|hiking|easy-running|run-walk|cycling|stationary-cycling|indoor-rowing|swimming|pool-walking|elliptical|marching|lateral-shuffle|core-sprint)$/.test(entry.id)||entry.pattern==='Conditioning')return 'Cardio';
 return 'Strength';
}
export function exerciseAllowedInScope(entry:Entry,scope?:ExercisePickerScope){
 if(!scope)return true;
 if(scope==='Athletic')return exerciseLibrarySection(entry)!=='Recovery';
 const section=exerciseLibrarySection(entry);
 return scope==='Strength'?section==='Strength'||section==='Mobility':scope==='Recovery'?section==='Recovery'||section==='Mobility':section===scope;
}

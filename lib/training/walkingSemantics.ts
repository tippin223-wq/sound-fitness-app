/** Keep named walking variants separate from pace and route descriptions. */
export function walkingSemanticName(name:string):string|null{
 if(/lunge|band.*walk|farmer|carry/i.test(name))return null;
 if(/hik|trail.*walk/i.test(name))return 'Hiking';
 if(!/walk/i.test(name))return null;
 if(/decline|downhill/i.test(name))return 'Decline Walking';
 if(/incline|uphill|hill/i.test(name))return 'Incline Walking';
 return 'Walking';
}
export const hikingElevationOptions=['Mostly incline','Mostly decline','Mixed elevation'] as const;
export function hikingElevation(modifier?:string){
 if(/mixed|uneven|trail|both/i.test(modifier||''))return 'Mixed elevation';
 if(/decline|downhill/i.test(modifier||''))return 'Mostly decline';
 if(/incline|uphill|hill/i.test(modifier||''))return 'Mostly incline';
 return 'Mixed elevation';
}
/** Presentation only: stored exercise identities and prescriptions remain intact. */
export function simpleExerciseSemanticName(name:string,variations:Array<{name:string}>=[]):string{
 const walking=walkingSemanticName(name);if(walking)return walking;
 const parts=name.split(/\s*[·•]\s*/).filter(Boolean),normalize=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,'');
 const known=[...parts].reverse().map(part=>variations.find(item=>normalize(item.name)===normalize(part))?.name).find(Boolean);
 if(known)return known;
 const base=parts[0]||name;
 if(/pool.walk/i.test(base))return 'Pool Walking';
 if(/swim/i.test(base))return 'Swimming';
 if(/run.walk|jog.*walk/i.test(base))return 'Run / Walk';
 if(/sprint/i.test(base))return 'Sprinting';
 if(/run|jog/i.test(base)&&!/row|lunge/i.test(base))return 'Running';
 if(/stationary.*cycl|indoor.*cycl/i.test(base))return 'Stationary Cycling';
 if(/cycl|bike|ride/i.test(base))return 'Cycling';
 if(/indoor.row/i.test(base))return 'Indoor Rowing';
 if(/rowing/i.test(base))return 'Rowing';
 return base.trim();
}

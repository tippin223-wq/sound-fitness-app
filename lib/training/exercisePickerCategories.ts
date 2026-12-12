/** Shared top-level grouping for exercise add and replacement pickers. */
export function exercisePickerDomain(category:string):string{
 if(['Walking & Hiking','Running','Cycling','Swimming','Rowing','Mixed Cardio'].includes(category))return 'Cardio';
 if(['Sprinting','Track','Speed & Agility','Jump Higher','Explosive Power','Tennis','Basketball','Football','Golf','Volleyball','Pickleball','Racquet Endurance','Athletic'].includes(category))return 'Athletics';
 return category==='Mobility'||category==='Recovery'?category:'Strength';
}

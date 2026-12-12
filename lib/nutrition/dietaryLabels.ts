const names=['Omnivore','Vegetarian','Vegan','Pescatarian','Gluten-free','Dairy-free','Nut-free','Halal','Kosher','Mediterranean'];
/** Compact presentation only. Preserve the complete original index for filtering. */
export function compactDietaryLabels(values:readonly string[]):string[]{
 const normalized=[...new Set(values.map(value=>names.find(name=>name.toLowerCase()===value.trim().toLowerCase())||value.trim()).filter(Boolean))];
 const redundant=new Set<string>();
 if(normalized.includes('Vegan'))for(const name of ['Vegetarian','Pescatarian','Dairy-free'])redundant.add(name);
 else if(normalized.includes('Vegetarian'))redundant.add('Pescatarian');
 return normalized.filter(name=>!redundant.has(name));
}

/** Display the current menu, not mutually exclusive alternative adaptations. */
export function currentMenuDietLabels(values:readonly string[],selected:readonly string[]=[]):string[]{
 if(selected.length)return compactDietaryLabels(selected).filter(value=>value!=='Omnivore');
 const labels=compactDietaryLabels(values);
 if(labels.includes('Omnivore'))return ['Omnivore'];
 return labels;
}

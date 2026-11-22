/** Pack measured sections without allowing the objective group to share a recap page. */
export function goalRecapPages(heights:number[],available:number,columns:number,breakBefore:number|number[],gap=16,objectiveHeadingHeight=0):number[][][]{
 const pages:number[][][]=[];
 const boundaries=[0,...new Set((Array.isArray(breakBefore)?breakBefore:[breakBefore]).filter(index=>index>0&&index<heights.length).sort((a,b)=>a-b)),heights.length];
 for(let part=0;part<boundaries.length-1;part++){
  const start=boundaries[part],end=boundaries[part+1];
  const capacity=Math.max(1,available-(part>0?objectiveHeadingHeight:0));
  const groups:number[][]=[];let group:number[]=[],height=0;
  for(let index=start;index<end;index++){
   if(group.length&&height+gap+heights[index]>capacity){groups.push(group);group=[];height=0;}
   height+=heights[index]+(group.length?gap:0);group.push(index);
  }
  if(group.length)groups.push(group);
  const width=Math.max(1,Math.floor(columns));
  for(let index=0;index<groups.length;index+=width)pages.push(groups.slice(index,index+width));
 }
 return pages;
}

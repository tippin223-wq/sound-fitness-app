/** Current weight is the baseline; the terminal segment is the proportional net change. */
export function weightChangeBar(current:number,goal:number) {
 const scale=Math.max(current,goal),change=goal-current;
 if(!Number.isFinite(scale)||current<=0||goal<=0)return {baseline:0,left:0,width:0,percent:0};
 return {baseline:current/scale*100,left:Math.min(current,goal)/scale*100,width:Math.abs(change)/scale*100,percent:change/current*100};
}

/** Shared colors keep a phase recognizable across week labels and training days. */
export function phaseColor(name:string):string{
 if(/foundation|baseline|intro/i.test(name))return '#38bdf8';
 if(/consolidat|recover|deload|taper/i.test(name))return '#34d399';
 if(/refine|technique|skill/i.test(name))return '#2dd4bf';
 if(/peak|test|competition/i.test(name))return '#fb7185';
 if(/intens|power|strength/i.test(name))return '#fb923c';
 if(/build|capacity|volume|accumul/i.test(name))return '#c084fc';
 if(/progress|develop/i.test(name))return '#fbbf24';
 const colors=['#38bdf8','#c084fc','#fbbf24','#34d399','#fb923c','#fb7185'];
 return colors[[...name.toLowerCase()].reduce((sum,letter)=>sum+letter.charCodeAt(0),0)%colors.length];
}

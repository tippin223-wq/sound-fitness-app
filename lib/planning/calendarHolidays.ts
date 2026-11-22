export type CalendarHoliday={date:string;name:string;observed:boolean};
const iso=(date:Date)=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
/** Nationwide U.S. federal holidays, including standard Mon–Fri observed dates.
 * Source: https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/
 * Regional holidays and one-off proclamations are not included.
 */
export function usFederalHolidays(year:number):CalendarHoliday[]{
 const result:CalendarHoliday[]=[];
 const add=(date:Date,name:string,fixed=false)=>{result.push({date:iso(date),name,observed:false});if(fixed&&(date.getDay()===0||date.getDay()===6)){const observed=new Date(date);observed.setDate(date.getDate()+(date.getDay()===6?-1:1));result.push({date:iso(observed),name:`${name} (observed)`,observed:true});}};
 const nth=(month:number,weekday:number,n:number)=>new Date(year,month,1+(weekday-new Date(year,month,1).getDay()+7)%7+(n-1)*7);
 add(new Date(year,0,1),"New Year’s Day",true);
 add(nth(0,1,3),"Martin Luther King Jr. Day");
 add(nth(1,1,3),"Washington’s Birthday");
 const memorial=new Date(year,5,0);memorial.setDate(memorial.getDate()-(memorial.getDay()+6)%7);add(memorial,"Memorial Day");
 add(new Date(year,5,19),"Juneteenth",true);
 add(new Date(year,6,4),"Independence Day",true);
 add(nth(8,1,1),"Labor Day");add(nth(9,1,2),"Columbus Day");
 add(new Date(year,10,11),"Veterans Day",true);add(nth(10,4,4),"Thanksgiving");
 add(new Date(year,11,25),"Christmas Day",true);
 return result.sort((a,b)=>a.date.localeCompare(b.date));
}
export function monthFederalHolidays(month:Date){const year=month.getFullYear(),prefix=`${year}-${String(month.getMonth()+1).padStart(2,"0")}-`;return [year-1,year,year+1].flatMap(usFederalHolidays).filter(day=>day.date.startsWith(prefix));}

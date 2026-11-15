"use client";
import {ArrowDownUp,Clock3,CalendarDays,CheckCircle2,Search,RotateCcw,Check,SlidersHorizontal,LayoutGrid,ChevronLeft,ChevronRight,Sparkles,Trophy,Baby,Accessibility,Activity,BicepsFlexed,Dumbbell,Flame,HeartPulse,HeartHandshake,PersonStanding,Scale,TrendingUp} from "lucide-react";
import {createPortal} from "react-dom";
import ProgramFilterSelect from "./ProgramFilterSelect";
import filterStyles from "./ProgramCategoryFilters.module.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {programMatchesGoals,programMatchesTimeline,programTimelineDistance} from "@/lib/programs/matchesGoals";
import {programPhoto,programDifficulty,programTimelineNote} from "@/lib/programs/programPresentation";
import {filterCatalog,type CatalogFilters} from "@/lib/programs/filterCatalog";
import { supabase } from "@/lib/supabaseClient";
import type { SharedProgram } from "@/lib/programs/types";

export default function SharedProgramCatalog({directions=[],onChoose,onFiltersChange,targetDays,onReview}:{directions?:string[];onChoose?:(program:SharedProgram)=>void;onReview?:(program:SharedProgram)=>void;onFiltersChange?:(filters:string[])=>void;targetDays?:number}) {
  const [filters,setFilters]=useState<string[]>(directions.filter(direction=>direction!=="Nutrition"));
  const [browsingCategories,setBrowsingCategories]=useState(true);
  const changeFilters=(next:string[])=>{setFilters(next);if(!next.length)setBrowsingCategories(true);onFiltersChange?.(next);};
  const categories=[{label:"Build Muscle",Icon:BicepsFlexed,color:"#c084fc"},{label:"Strength",Icon:Dumbbell,color:"#38bdf8"},{label:"Conditioning",Icon:Activity,color:"#fb923c"},{label:"Lose Fat",Icon:Flame,color:"#fb7185"},{label:"Mobility",Icon:PersonStanding,color:"#2dd4bf"},{label:"Recovery",Icon:HeartHandshake,color:"#a78bfa"},{label:"Performance",Icon:TrendingUp,color:"#fbbf24"},{label:"General Health",Icon:HeartPulse,color:"#6ee7b7"},{label:"Maintain",Icon:Scale,color:"#93c5fd"},{label:"Sports",Icon:Trophy,color:"#fbbf24"},{label:"Prenatal & Postnatal",Icon:Baby,color:"#f9a8d4"},{label:"Older Adults",Icon:PersonStanding,color:"#fbbf24"},{label:"Adaptive Training",Icon:Accessibility,color:"#a78bfa"},{label:"General Specialty",Icon:Sparkles,color:"#e879f9"}];
  const categoryGroups=[
    {title:"Strength & Physique",color:"#c084fc",Icon:Dumbbell,labels:["Build Muscle","Strength","Lose Fat","Maintain"]},
    {title:"Fitness & Performance",color:"#fbbf24",Icon:Trophy,labels:["Conditioning","Performance","Sports"]},
    {title:"Health & Recovery",color:"#2dd4bf",Icon:HeartPulse,labels:["General Health","Mobility","Recovery"]},
    {title:"Specialty",color:"#e879f9",Icon:Sparkles,labels:["Prenatal & Postnatal","Older Adults","Adaptive Training","General Specialty"]},
  ];
  const recommendedCategories=categories.filter(category=>directions.includes(category.label)).map(category=>category.label);
  const overviewGroups=recommendedCategories.length?[{title:"Recommended",color:"#fbbf24",Icon:Sparkles,labels:recommendedCategories},...categoryGroups]:categoryGroups;
  const groupedCategories=categoryGroups.flatMap(group=>group.labels.map(label=>categories.find(category=>category.label===label)!));
  const previewRail=useRef<HTMLDivElement>(null);
  const [previewRows,setPreviewRows]=useState(1);
  const [previewCardHeight,setPreviewCardHeight]=useState(120);
  const [previewEdges,setPreviewEdges]=useState({left:false,right:false});
  const updatePreviewEdges=()=>{const el=previewRail.current;if(el)setPreviewEdges({left:el.scrollLeft>2,right:el.scrollLeft+el.clientWidth<el.scrollWidth-2});};
  useLayoutEffect(()=>{
    const el=previewRail.current;if(!el)return;
    const dialog=el.closest("dialog");
    const measure=()=>{const bottom=Math.min(window.innerHeight,dialog?.getBoundingClientRect().bottom || window.innerHeight);const footer=el.parentElement?.querySelector<HTMLElement>("[data-category-selection-footer]");const available=bottom-el.getBoundingClientRect().top-100-(footer?.getBoundingClientRect().height || 44);const rows=available>=190?2:1;setPreviewRows(rows);setPreviewCardHeight(Math.max(82,Math.min(240,Math.floor((available-6)/rows))));updatePreviewEdges();};
    const observer=new ResizeObserver(measure);observer.observe(el);const footer=el.parentElement?.querySelector<HTMLElement>("[data-category-selection-footer]");if(footer)observer.observe(footer);if(dialog)observer.observe(dialog);measure();window.addEventListener("resize",measure);return()=>{observer.disconnect();window.removeEventListener("resize",measure);};
  },[browsingCategories]);
  useLayoutEffect(()=>{updatePreviewEdges();},[previewRows,previewCardHeight]);
  const pagePreview=(direction:number)=>{const el=previewRail.current;if(el)el.scrollBy({left:direction*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
  const [categoryPickerOpen,setCategoryPickerOpen]=useState(false);
  const [filterMenuOpen,setFilterMenuOpen]=useState(false);
  const filterMenu=useRef<HTMLDivElement>(null);
  const categoryPicker=useRef<HTMLDivElement>(null);
  const categoryPopup=useRef<HTMLDivElement>(null);
  const [categoryPopupTop,setCategoryPopupTop]=useState(0);
  const categoryRail=useRef<HTMLDivElement>(null);
  const [categoryEdges,setCategoryEdges]=useState({left:false,right:false});
  const updateCategoryEdges=()=>{const rail=categoryRail.current;if(rail)setCategoryEdges({left:rail.scrollLeft>2,right:rail.scrollLeft+rail.clientWidth<rail.scrollWidth-2});};
  const scrollCategories=(direction:number)=>{
    const rail=categoryRail.current;if(!rail)return;
    const left=Math.max(0,Math.min(rail.scrollWidth-rail.clientWidth,rail.scrollLeft+direction*rail.clientWidth*.75));
    const center=left+rail.clientWidth/2;
    const cards=[...rail.querySelectorAll<HTMLElement>("[data-category-index]")];
    let closest=0,distance=Infinity;
    cards.forEach((card,index)=>{const cardCenter=card.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft+card.offsetWidth/2;const delta=Math.abs(cardCenter-center);if(delta<distance){distance=delta;closest=index;}});
    setHighlightedCategory(closest);
    rail.scrollTo({left,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  };

  const [highlightedCategory,setHighlightedCategory]=useState(0);
  const highlightCategory=(index:number)=>{const next=Math.max(0,Math.min(groupedCategories.length-1,index));setHighlightedCategory(next);const rail=categoryRail.current,card=rail?.querySelectorAll<HTMLElement>("[data-category-index]")[next];if(rail&&card)rail.scrollTo({left:card.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft-(rail.clientWidth-card.offsetWidth)/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
  useEffect(()=>{
    if(!categoryPickerOpen)return;
    const closeOutside=(event:PointerEvent)=>{const target=event.target as Node;const trigger=categoryPicker.current?.querySelector("button");if(!categoryPopup.current?.contains(target)&&!trigger?.contains(target))setCategoryPickerOpen(false);};
    const closeEscape=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setCategoryPickerOpen(false);categoryPicker.current?.querySelector<HTMLButtonElement>("button")?.focus();}};
    document.addEventListener("pointerdown",closeOutside,true);document.addEventListener("keydown",closeEscape,true);
    return()=>{document.removeEventListener("pointerdown",closeOutside,true);document.removeEventListener("keydown",closeEscape,true);};
  },[categoryPickerOpen]);
  useLayoutEffect(()=>{
    if(!categoryPickerOpen)return;
    highlightCategory(highlightedCategory);updateCategoryEdges();
    const rail=categoryRail.current;if(!rail)return;
    const observer=new ResizeObserver(updateCategoryEdges);observer.observe(rail);
    return()=>observer.disconnect();
  },[categoryPickerOpen]);
  useLayoutEffect(()=>{
    if(!categoryPickerOpen)return;
    const position=()=>setCategoryPopupTop(categoryPicker.current?.getBoundingClientRect().bottom || 0);
    position();window.addEventListener("resize",position);document.addEventListener("scroll",position,true);
    return()=>{window.removeEventListener("resize",position);document.removeEventListener("scroll",position,true);};
  },[categoryPickerOpen]);
  useEffect(()=>{
    if(!filterMenuOpen)return;
    const outside=(event:PointerEvent)=>{if(!filterMenu.current?.contains(event.target as Node)&&!(event.target as Element).closest?.("[data-program-filter-options]"))setFilterMenuOpen(false);};
    const escape=(event:KeyboardEvent)=>{if((event.target as Element).closest?.("[data-program-filter-options]"))return;if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setFilterMenuOpen(false);filterMenu.current?.querySelector<HTMLButtonElement>("button")?.focus();}};
    document.addEventListener("pointerdown",outside,true);document.addEventListener("keydown",escape,true);
    return()=>{document.removeEventListener("pointerdown",outside,true);document.removeEventListener("keydown",escape,true);};
  },[filterMenuOpen]);
  useEffect(()=>{setFilters(directions.filter(direction=>direction!=="Nutrition"));setBrowsingCategories(true);const first=groupedCategories.findIndex(item=>directions.includes(item.label));highlightCategory(first<0?0:first);},[directions.join("|")]);
  const [programs,setPrograms]=useState<Array<{program_id:string;version:number;title:string;weeks:number;sessionsPerWeek?:number;workoutCount?:number;difficulty?:number;totalLevels:number;status:string;category?:string;goal?:string}>>([]);
  const [plan,setPlan]=useState<SharedProgram|null>(null);
  const [selected,setSelected]=useState<string>("");
  const [message,setMessage]=useState("Loading shared plans…");
  const [catalogFilters,setCatalogFilters]=useState<CatalogFilters>({duration:"all",frequency:"all",status:"all",search:"",sort:targetDays===undefined?"name":"closest"});
  const updateCatalogFilter=(key:keyof CatalogFilters,value:string)=>setCatalogFilters(current=>({...current,[key]:value}));
  useEffect(()=>{if(targetDays===undefined)setCatalogFilters(current=>({...current,duration:current.duration==="goal"?"all":current.duration,sort:current.sort==="closest"?"name":current.sort}));},[targetDays]);
  useEffect(()=>{
    let active=true;
    void (async()=>{
      const [shared,previews]=await Promise.allSettled([
        supabase.from("fitness_program_versions").select("program_id,version,title:definition->>title,category:definition->>category,goal:definition->>goal,weeks:definition->weeks,sessionsPerWeek:definition->sessionsPerWeek,totalLevels:definition->totalLevels,status:definition->>status").order("program_id"),
        fetch("/api/program-catalog").then(response=>{if(!response.ok)throw new Error("Preview catalog unavailable");return response.json();}),
      ]);
      if(!active)return;
      const latest=new Map<string,(typeof programs)[number]>();
      const previewRows=previews.status==="fulfilled"?previews.value.programs:[];
      for(const row of previewRows || [])latest.set(row.program_id,row);
      const sharedRows=shared.status==="fulfilled"&&!shared.value.error?shared.value.data:[];
      for(const row of sharedRows || []){const p=row as unknown as (typeof programs)[number];if(!latest.has(p.program_id)||latest.get(p.program_id)!.version<=p.version)latest.set(p.program_id,{...(latest.get(p.program_id)?.version===p.version?latest.get(p.program_id):{}),...p});}
      setPrograms([...latest.values()]);
      const sharedFailed=shared.status==="rejected"||Boolean(shared.value.error);
      setMessage(sharedFailed?"Shared programs could not be loaded. Review previews are shown; your saved plan has not changed.":previews.status==="rejected"?"Additional review previews could not be loaded.":latest.size?"":"No programs available yet.");
    })();
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{setSelected("");setPlan(null);},[filters.join("|"),targetDays,catalogFilters.duration,catalogFilters.frequency,catalogFilters.status,catalogFilters.search]);
  const version=programs.find(p=>p.program_id===selected)?.version;
  useEffect(()=>{
    let active=true;
    if(!selected||!version)return;
    void (async()=>{
      let definition:SharedProgram|undefined;
      const {data,error}=await supabase.from("fitness_program_versions").select("definition").eq("program_id",selected).eq("version",version).maybeSingle();
      if(!active)return;
      if(data)definition=data.definition as SharedProgram;
      else {
        try{const response=await fetch(`/api/program-catalog?id=${encodeURIComponent(selected)}`);if(response.ok)definition=(await response.json()).definition;}catch{/* Display a recoverable load message below. */}
      }
      if(!active)return;
      if(!definition){setMessage(error?"This shared program could not be loaded.":"This program preview could not be loaded.");return;}
      setPlan(definition);setMessage("");onReview?.(definition);
    })();
    return()=>{active=false;};
  },[selected,version]);
  const categoryVisual=(program:{title:string;category?:string;goal?:string})=>{
    const normalize=(value:string)=>value.toLowerCase().replace(/[^a-z]/g,"");
    return categories.find(category=>normalize(category.label)===normalize(program.category || ""))
      || (program.category ? categories.find(category=>programMatchesGoals({title:"",category:program.category},[category.label])) : undefined)
      || categories.find(category=>programMatchesGoals(program,[category.label])) || categories.find(category=>category.label==="General Specialty")!;
  };

  const overviewPhoto=(label:string)=>({"Build Muscle":"/onboarding-equipment-dumbbells.jpg",Strength:"/news/strength-training.jpg",Conditioning:"/news/cycling.jpg","Lose Fat":"/onboarding-location-outdoors-travel.jpg",Nutrition:"/news/balanced-nutrition.jpg",Mobility:"/onboarding-workout-focus-photo.jpg",Recovery:"/news/sleep-recovery.jpg",Performance:"/news/sports-court.jpg","General Health":"/news/swimming.jpg",Maintain:"/onboarding-home-gym-equipment.jpg",Sports:"/news/tennis.jpg",Specialty:"/onboarding-equipment-bands.jpg","General Specialty":"/onboarding-equipment-bands.jpg","Prenatal & Postnatal":"/onboarding-goal-planning-photo.jpg","Older Adults":"/onboarding-location-outdoors-travel.jpg","Adaptive Training":"/onboarding-equipment-bands.jpg"} as Record<string,string>)[label];
  const detailVisual=plan?categoryVisual(plan):null;
  const categoryMatches=programs.filter(program=>!programMatchesGoals(program,["Nutrition"])&&programMatchesGoals(program,filters));
  const matching=filterCatalog(categoryMatches,catalogFilters,targetDays);
  const programRail=useRef<HTMLDivElement>(null);
  const programPageTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>()=>{if(programPageTimer.current)clearTimeout(programPageTimer.current);},[]);
  const [programColumns,setProgramColumns]=useState(1);
  const [programCardHeight,setProgramCardHeight]=useState(150);
  const [programPage,setProgramPage]=useState(0);
  const programsPerPage=programColumns*2;
  const programPageCount=Math.ceil(matching.length/programsPerPage);
  const programPages=Array.from({length:programPageCount},(_,index)=>matching.slice(index*programsPerPage,(index+1)*programsPerPage));
  useLayoutEffect(()=>{
    const rail=programRail.current;if(!rail)return;
    const measure=()=>{setProgramColumns(Math.max(1,Math.min(4,Math.floor(rail.clientWidth/290))));const bottom=Math.min(window.innerHeight,rail.closest("dialog")?.getBoundingClientRect().bottom || window.innerHeight);setProgramCardHeight(Math.max(132,Math.min(154,Math.floor((bottom-rail.getBoundingClientRect().top-58)/2))));};
    const observer=new ResizeObserver(measure);observer.observe(rail);measure();window.addEventListener("resize",measure);return()=>{observer.disconnect();window.removeEventListener("resize",measure);};
  },[browsingCategories,matching.length]);
  const resultKey=matching.map(program=>program.program_id).join("|");
  useLayoutEffect(()=>{if(programPageTimer.current)clearTimeout(programPageTimer.current);setProgramPage(0);programRail.current?.scrollTo({left:0,behavior:"instant"});},[resultKey,programColumns]);
  const goToProgramPage=(page:number)=>{const rail=programRail.current;if(!rail)return;const next=Math.max(0,Math.min(programPageCount-1,page));if(programPageTimer.current)clearTimeout(programPageTimer.current);rail.scrollTo({left:next*rail.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
  const activeFilterCount=[catalogFilters.duration!=="all",catalogFilters.frequency!=="all",catalogFilters.status!=="all",Boolean(catalogFilters.search.trim())].filter(Boolean).length;
  return <section className="py-2 text-white" aria-label="Program catalogue">
    {browsingCategories ? <div><div ref={previewRail} className={filterStyles.categoryPreview} style={{"--preview-card-height":`${previewCardHeight}px`} as import("react").CSSProperties} onScroll={updatePreviewEdges} role="group" aria-label="Choose a program category">{overviewGroups.map(group=><section className={filterStyles.categoryGroup} key={group.title} aria-label={group.title} style={{"--group-color":group.color} as import("react").CSSProperties}><h3><group.Icon aria-hidden="true"/>{group.title}</h3><div className={filterStyles.previewGroupCards} style={{gridTemplateRows:`repeat(${previewRows},var(--preview-card-height))`,gridTemplateColumns:`repeat(${Math.ceil(Math.max(...categoryGroups.map(item=>item.labels.length))/previewRows)},minmax(0,1fr))`}}>{group.labels.map(label=>{const {Icon,color}=categories.find(category=>category.label===label)!;const index=groupedCategories.findIndex(category=>category.label===label);return <button key={label} type="button" aria-pressed={filters.includes(label)} data-goal-category={directions.includes(label)} onClick={()=>{setHighlightedCategory(index);changeFilters(filters.includes(label)?filters.filter(item=>item!==label):[...filters,label]);}} style={{"--category-color":color} as import("react").CSSProperties}><img className={filterStyles.overviewCategoryPhoto} src={overviewPhoto(label)} alt="" loading="lazy"/><span className={filterStyles.overviewCategoryHeading}><Icon aria-hidden="true"/><strong>{label}</strong></span><small className={filterStyles.categoryCount}>({programs.filter(program=>programMatchesGoals(program,[label])).length})</small>{directions.includes(label) && <small className={filterStyles.goalCategoryLabel}><Sparkles className={filterStyles.goalCategoryIcon} aria-hidden="true"/><span>Goal</span><span>category</span></small>}</button>;})}</div></section>)}</div><nav className={filterStyles.arrows} aria-label="Browse program category pages"><button type="button" aria-label="Previous category page" disabled={!previewEdges.left} onClick={()=>pagePreview(-1)}><ChevronLeft aria-hidden="true"/></button><button type="button" aria-label="Next category page" disabled={!previewEdges.right} onClick={()=>pagePreview(1)}><ChevronRight aria-hidden="true"/></button></nav><div data-category-selection-footer className={filterStyles.previewSelectionFooter}>
      <div className={filterStyles.selectedCategoryIcons} aria-label="Selected categories">{categories.filter(category=>filters.includes(category.label)).map(({label,Icon,color})=><button type="button" key={label} title={`Remove ${label}`} aria-label={`Remove ${label} category`} onClick={()=>changeFilters(filters.filter(category=>category!==label))} style={{"--category-color":color} as import("react").CSSProperties}><Icon aria-hidden="true"/></button>)}</div>
      <button type="button" className={filterStyles.categoryContinue} aria-label="View programs in selected categories" disabled={!filters.length} onClick={()=>setBrowsingCategories(false)}><span>Proceed</span><ChevronRight aria-hidden="true"/></button>
    </div></div> : <>
    <nav className={filterStyles.categorySelectionBar} aria-label="Selected program categories">
      <button type="button" className={filterStyles.backCategories} onClick={()=>{setCategoryPickerOpen(false);setFilterMenuOpen(false);setBrowsingCategories(true);}}><ChevronLeft aria-hidden="true"/>Back to categories</button>

    </nav>
    <div ref={categoryPicker} className={filterStyles.categoryPicker}>
      <div className={filterStyles.categoryControlRow}>
      <button type="button" className={filterStyles.categoryPickerTrigger} aria-label="Choose program categories" aria-expanded={categoryPickerOpen} onClick={()=>{setCategoryPickerOpen(open=>!open);setFilterMenuOpen(false);}} style={{"--category-color":"#a5f3fc"} as import("react").CSSProperties}><LayoutGrid aria-hidden="true"/><ChevronRight aria-hidden="true" data-open={categoryPickerOpen}/></button>
      <div className={filterStyles.selectedCategoryIcons}>{categories.filter(category=>filters.includes(category.label)).map(({label,Icon,color})=><button type="button" key={label} title={`Remove ${label}`} aria-label={`Remove ${label} category`} onClick={()=>changeFilters(filters.filter(category=>category!==label))} style={{"--category-color":color} as import("react").CSSProperties}><Icon aria-hidden="true"/></button>)}</div>
      </div>
      {categoryPickerOpen && createPortal(<div ref={categoryPopup} className={filterStyles.categoryPickerPopup} style={{"--category-popup-top":`${categoryPopupTop}px`} as import("react").CSSProperties} role="region" aria-label="Program category selector">
    <div ref={categoryRail} className={filterStyles.rail} onScroll={updateCategoryEdges} role="group" aria-label="Filter program categories">{categoryGroups.map(group=><section className={filterStyles.categoryGroup} key={group.title} aria-label={group.title} style={{"--group-color":group.color} as import("react").CSSProperties}><h3><group.Icon aria-hidden="true"/>{group.title}</h3><div className={filterStyles.filterGroupCards}>{group.labels.map(label=>{const {Icon,color}=categories.find(category=>category.label===label)!;const index=groupedCategories.findIndex(category=>category.label===label);return <button key={label} data-category-index={index} type="button" aria-pressed={filters.includes(label)} data-highlighted={highlightedCategory===index} onClick={()=>{highlightCategory(index);changeFilters(filters.includes(label)?filters.filter(item=>item!==label):[...filters,label]);}} style={{"--category-color":color} as import("react").CSSProperties}><Icon aria-hidden="true"/><span>{label}</span><small className={filterStyles.categoryCount}>({programs.filter(program=>programMatchesGoals(program,[label])).length})</small></button>;})}</div></section>)}</div>
    <nav className={filterStyles.arrows} aria-label="Highlight program category"><button type="button" aria-label="Previous program category" disabled={!categoryEdges.left} onClick={()=>scrollCategories(-1)}><ChevronLeft aria-hidden="true"/></button><button type="button" aria-label="Next program category" disabled={!categoryEdges.right} onClick={()=>scrollCategories(1)}><ChevronRight aria-hidden="true"/></button></nav>
      </div>,categoryPicker.current?.closest("dialog") || document.body)}
    </div>
    <div ref={filterMenu} className={filterStyles.catalogFilters}>
      <button type="button" className={filterStyles.filterMenuTrigger} aria-label="Filter and sort programs" aria-expanded={filterMenuOpen} aria-controls="program-filter-popup" onClick={()=>{setFilterMenuOpen(open=>!open);setCategoryPickerOpen(false);}}><SlidersHorizontal aria-hidden="true"/><span>Filter & sort{activeFilterCount?` (${activeFilterCount})`:""}</span><small>{matching.length} programs</small><ChevronRight aria-hidden="true"/></button>
      {filterMenuOpen && <div id="program-filter-popup" className={filterStyles.filterMenuPopup} role="region" aria-label="Program filters and sorting"><header className={filterStyles.filterMenuHeading}><span><SlidersHorizontal aria-hidden="true"/>Refine programs</span><small aria-live="polite">{matching.length} results</small></header><div className={filterStyles.catalogFilterFields}>
        <label><span><ArrowDownUp aria-hidden="true"/>Sort by</span><ProgramFilterSelect label="Sort programs" value={catalogFilters.sort} color="#67e8f9" onChange={value=>updateCatalogFilter("sort",value)} options={[...(targetDays!==undefined?[{value:"closest",label:"Closest to goal timeline"}]:[]),{value:"shortest",label:"Shortest first"},{value:"longest",label:"Longest first"},{value:"fewest",label:"Fewest sessions per week"},{value:"name",label:"Name A–Z"}]}/></label>
        <label><span><Clock3 aria-hidden="true"/>Duration</span><ProgramFilterSelect label="Program duration" value={catalogFilters.duration} color="#fbbf24" onChange={value=>updateCatalogFilter("duration",value)} options={[{value:"all",label:"Any duration"},...(targetDays!==undefined?[{value:"goal",label:"Within 2 weeks of my goal"}]:[]),{value:"short",label:"Up to 4 weeks"},{value:"medium",label:"5–8 weeks"},{value:"long",label:"9–12 weeks"},{value:"extended",label:"13+ weeks"}]}/></label>
        <label><span><CalendarDays aria-hidden="true"/>Weekly sessions</span><ProgramFilterSelect label="Program sessions per week" value={catalogFilters.frequency} color="#a78bfa" onChange={value=>updateCatalogFilter("frequency",value)} options={[{value:"all",label:"Any schedule"},{value:"2",label:"2 sessions"},{value:"3",label:"3 sessions"},{value:"4+",label:"4+ sessions"}]}/></label>
        <label><span><CheckCircle2 aria-hidden="true"/>Availability</span><ProgramFilterSelect label="Program availability" value={catalogFilters.status} color="#6ee7b7" onChange={value=>updateCatalogFilter("status",value)} options={[{value:"all",label:"All previews & available"},{value:"published",label:"Available to choose"},{value:"review",label:"In review"}]}/></label>
        <label className={filterStyles.filterSearch}><span><Search aria-hidden="true"/>Find a program</span><input type="search" aria-label="Search programs" placeholder="Program name" value={catalogFilters.search} onChange={event=>updateCatalogFilter("search",event.target.value)}/></label>
      </div>
      {targetDays!==undefined&&<p className={filterStyles.timelineNotice}>Goal timeline: {Number((targetDays/7).toFixed(1))} weeks. Timeline matching allows two weeks either side.</p>}
      <footer className={filterStyles.filterMenuActions}><button type="button" className={filterStyles.filterMenuReset} onClick={()=>setCatalogFilters({duration:"all",frequency:"all",status:"all",search:"",sort:targetDays===undefined?"name":"closest"})}><RotateCcw aria-hidden="true"/>Reset</button><button type="button" className={filterStyles.filterMenuDone} onClick={()=>setFilterMenuOpen(false)}><Check aria-hidden="true"/>Done</button></footer>
      </div>}
    </div>
    {message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    <div ref={programRail} className={filterStyles.programPages} aria-label="Program result pages" onScroll={event=>{const rail=event.currentTarget;if(programPageTimer.current)clearTimeout(programPageTimer.current);programPageTimer.current=setTimeout(()=>{setProgramPage(Math.max(0,Math.min(programPageCount-1,Math.round(rail.scrollLeft/rail.clientWidth))));},120);}} style={{"--program-columns":programColumns,"--program-card-height":`${programCardHeight}px`} as import("react").CSSProperties}>{programPages.map((page,pageIndex)=><div className={filterStyles.programGrid} key={pageIndex} role="group" aria-label={`Program page ${pageIndex+1}`}>{page.map(p=>{
      const visual=categoryVisual(p),Icon=visual.Icon,photo=programPhoto(p),difficulty=programDifficulty(p);
      const comparison=programTimelineNote(Number(p.weeks),targetDays);
      return <button key={p.program_id} type="button" aria-pressed={selected===p.program_id} onClick={()=>{if(selected===p.program_id)return;setPlan(null);setMessage("Loading program…");setSelected(p.program_id);}} className={filterStyles.programCard} style={{"--category-color":visual.color} as import("react").CSSProperties}>
        <img className={filterStyles.programPhoto} src={photo.src} alt={photo.alt} loading="lazy"/><Icon aria-hidden="true"/><span className={filterStyles.programCategory}>{visual.label}</span><strong>{p.title}</strong>
        <span className={filterStyles.programFacts}><span className={filterStyles.programDuration}>{p.weeks}-week program</span>{comparison&&<span className={filterStyles.programComparison}>({comparison})</span>}<span>{p.workoutCount!==undefined?`${p.workoutCount} scheduled ${p.workoutCount===1?"workout":"workouts"}`:p.sessionsPerWeek!==undefined?`${p.sessionsPerWeek} sessions per week`:"Workout schedule in preview"}</span></span>
        <span className={filterStyles.programDifficulty} role="meter" aria-label="Estimated program difficulty" aria-valuemin={1} aria-valuemax={10} aria-valuenow={difficulty} title="Estimated program demand based on category, weekly sessions and technique/interval focus. Not a personalized fitness assessment."><svg viewBox="0 0 40 40" aria-hidden="true">{Array.from({length:10},(_,index)=><circle key={index} cx="20" cy="20" r="16" fill="none" pathLength="100" stroke={index<difficulty?(difficulty>=7?"#fb7185":difficulty>=4?"#fbbf24":"#6ee7b7"):"#ffffff18"} strokeWidth="3" strokeDasharray="7 93" strokeDashoffset={-index*10} transform="rotate(-90 20 20)"/>)}<text x="20" y="23" textAnchor="middle">{difficulty}</text></svg><span>Difficulty<small>{difficulty}/10 · estimated</small></span></span>
      </button>;
    })}</div>)}</div>
    {programPageCount>0&&<nav className={filterStyles.programPagination} aria-label="Program pages"><button type="button" aria-label="Previous program page" disabled={programPage===0} onClick={()=>goToProgramPage(programPage-1)}><ChevronLeft aria-hidden="true"/></button><span aria-live="polite">Page {programPage+1} of {programPageCount}</span><button type="button" aria-label="Next program page" disabled={programPage>=programPageCount-1} onClick={()=>goToProgramPage(programPage+1)}><ChevronRight aria-hidden="true"/></button></nav>}

    {!message && programs.length>0 && !matching.length && <p className="text-sm text-slate-400">No programs match these filters yet. Specialty programs appear here once they are authored for that population; try another category or reset the filters.</p>}
    {plan&&detailVisual&&<div className={`mt-5 space-y-3 pt-4 ${filterStyles.programDetail}`} style={{"--category-color":detailVisual.color} as import("react").CSSProperties}>
      <h3 className={filterStyles.programDetailTitle}><detailVisual.Icon aria-hidden="true"/>{plan.title}</h3>{onChoose && plan.status === "published" && <button type="button" className="text-sm font-bold text-cyan-200 underline" onClick={()=>onChoose(plan)}>Choose this program</button>}<p>{plan.goal}</p><p className="text-sm text-slate-400">{plan.audience}</p>
      <p className="text-sm">{plan.activities.filter(activity=>activity.kind==="workout").length} scheduled workouts · {plan.weeks}-week program · {plan.sessionsPerWeek} sessions per week</p>
      {plan.dietaryPreferences.length>0&&<p className="text-sm">Diet options: {plan.dietaryPreferences.join(", ")}. {plan.nutritionPolicy}</p>}
      <details><summary className="cursor-pointer text-cyan-200">Schedule & signals</summary><ol className="mt-3 max-h-96 space-y-3 overflow-y-auto">{plan.activities.map(a=><li key={a.id} className="rounded-xl bg-white/5 p-3"><b>Week {a.week} · Day {a.day} — {a.title}</b><p className="mt-1 text-sm">{a.prescription}</p>{a.exercises?.map(e=><p key={e.name} className="text-sm text-slate-300">{e.name} · {e.sets} × {e.reps} · {e.restSeconds}s rest</p>)}<p className="mt-2 text-xs text-cyan-200">{a.signal.action} · {a.points} progress points</p></li>)}</ol></details>
      <details><summary className="cursor-pointer text-cyan-200">Level rewards</summary><ol className="mt-3 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">{plan.rewards.map(r=><li key={r.id} className="rounded-xl bg-white/5 p-3 text-sm">Level {r.level}<br/>{r.kind==="currency"?`${r.amount} ${r.asset}`:r.name}{r.fulfillment==="design"&&<span className="block text-xs text-amber-200">Asset in design</span>}</li>)}</ol></details>
      {plan.status==="review"&&<p className="text-sm text-amber-200">Preview only while the program and milestone assets are reviewed. Your current plan and progress stay unchanged.</p>}
    </div>}
    </>}
  </section>;
}

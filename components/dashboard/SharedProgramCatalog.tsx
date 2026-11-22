"use client";
import {Info,X,Bike,Footprints,Waves,Wind,StretchHorizontal,BedDouble,UtensilsCrossed,Droplets,ShoppingBasket,Timer,Repeat2,Apple,Star,Heart,ArrowDownUp,Clock3,CalendarDays,Search,RotateCcw,Check,SlidersHorizontal,LayoutGrid,ChevronLeft,ChevronRight,Sparkles,Trophy,Baby,Accessibility,Activity,BicepsFlexed,Dumbbell,Flame,HeartPulse,HeartHandshake,PersonStanding,Scale,TrendingUp} from "lucide-react";
import {createPortal} from "react-dom";
import ProgramFilterSelect from "./ProgramFilterSelect";
import filterStyles from "./ProgramCategoryFilters.module.css";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import {useProfile} from "@/components/profile/ProfileProvider";
import {programPhoto,programDifficulty,programIntensity,profileTrainingIntensity,programTimelineNote,programTimelineOffset} from "@/lib/programs/programPresentation";
import {categoryDescriptions,domainCategories,programCategory,matchesProgramCategory,recommendedProgramCategories,matchesProgramDetails,programFilterMetadata,type CatalogProgram} from "@/lib/programs/programTaxonomy";
import {filterCatalog,type CatalogFilters} from "@/lib/programs/filterCatalog";
import { supabase } from "@/lib/supabaseClient";
import {planningKeys,planningOwner,planningSnapshot,readPlanning,subscribePlanning,writePlanning} from "@/lib/planning/store";
import type { SharedProgram } from "@/lib/programs/types";

const indicatorParticles=[{x:23,drift:-2,duration:2.2,delay:-.4},{x:37,drift:2,duration:2.6,delay:-1.7},{x:50,drift:-1,duration:2.4,delay:-.9},{x:63,drift:2,duration:2.8,delay:-2.3},{x:76,drift:-2,duration:2.3,delay:-1.2}];
function CategoryIndicatorParticles(){return <span className={filterStyles.indicatorParticles} aria-hidden="true">{indicatorParticles.map((particle,index)=><i key={index} style={{left:`${particle.x}%`,"--particle-drift":`${particle.drift}px`,animationDuration:`${particle.duration}s`,animationDelay:`${particle.delay}s`} as import("react").CSSProperties}/>)}</span>;}

export default function SharedProgramCatalog({directions=[],onChoose,onFiltersChange,targetDays,onReview,programType="Strength",startInResults=false,initialCategories,priorityAreas=[],preferredWeeklySessions}:{preferredWeeklySessions?:number;priorityAreas?:string[];startInResults?:boolean;initialCategories?:string[];programType?:"Strength"|"Cardio"|"Nutrition"|"Recovery";directions?:string[];onChoose?:(program:SharedProgram)=>void;onReview?:(program:SharedProgram)=>void;onFiltersChange?:(filters:string[])=>void;targetDays?:number}) {
  const {profile}=useProfile();
  const preferredIntensity=programType==="Nutrition"?null:profileTrainingIntensity(profile);
  useSyncExternalStore(subscribePlanning,planningSnapshot,planningSnapshot);
  const savedFavorites=readPlanning<string[]>(planningKeys.libraryFavorites,[]);
  const favorites=Array.isArray(savedFavorites)?savedFavorites:[];
  const favoriteOwner=planningOwner();
  const toggleProgramFavorite=(id:string)=>{
    try {
      if(planningOwner()!==favoriteOwner)throw new Error("Your account changed. Please try again.");
      const current=readPlanning<unknown>(planningKeys.libraryFavorites,[]);
      if(!Array.isArray(current)||current.some(item=>typeof item!=="string"))throw new Error("Saved favorites need review before changing them.");
      const key=`program:${id}`;
      writePlanning(planningKeys.libraryFavorites,current.includes(key)?current.filter(item=>item!==key):[...current,key]);
    }catch(error){setMessage(error instanceof Error?error.message:"Favorite could not be saved.");}
  };

  const [categoryInfo,setCategoryInfo]=useState<string|null>(null);
  const allowedLabels=domainCategories[programType];
  const recommendedCategories=recommendedProgramCategories(programType,directions);
  const [filters,setFilters]=useState<string[]>(initialCategories ?? recommendedCategories);
  const [browsingCategories,setBrowsingCategories]=useState(!startInResults);
  const changeFilters=(next:string[])=>{setFilters(next);if(!next.length)setBrowsingCategories(true);onFiltersChange?.(next);};
  const categoryArtwork:Record<string,{Icon:typeof Apple;color:string;photo:string}>={
    "Build Muscle":{Icon:BicepsFlexed,color:"#c084fc",photo:"/onboarding-equipment-dumbbells.jpg"},
    "Build Strength":{Icon:Dumbbell,color:"#38bdf8",photo:"/news/strength-training.jpg"},
    "General Fitness":{Icon:HeartPulse,color:"#6ee7b7",photo:"/onboarding-home-gym-equipment.jpg"},
    "Muscular Endurance":{Icon:Repeat2,color:"#fb923c",photo:"/onboarding-equipment-bands.jpg"},
    "Walking & Hiking":{Icon:Footprints,color:"#4ade80",photo:"/onboarding-location-outdoors-travel.jpg"},
    Running:{Icon:Activity,color:"#fb7185",photo:"/news/articles/editorial-2026-11-07-community-restart.jpg"},
    Cycling:{Icon:Bike,color:"#fb923c",photo:"/news/cycling.jpg"},
    Swimming:{Icon:Waves,color:"#38bdf8",photo:"/news/swimming.jpg"},
    Rowing:{Icon:Activity,color:"#2dd4bf",photo:"/programs/rowing-machines.jpg"},
    "Mixed Cardio":{Icon:HeartPulse,color:"#fbbf24",photo:"/onboarding-equipment-cardio.jpg"},
    "Speed & Agility":{Icon:TrendingUp,color:"#a78bfa",photo:"/news/sports-court.jpg"},
    Mobility:{Icon:PersonStanding,color:"#2dd4bf",photo:"/onboarding-workout-focus-photo.jpg"},
    Flexibility:{Icon:StretchHorizontal,color:"#a78bfa",photo:"/news/articles/editorial-2026-11-07-training-movement-break.jpg"},
    "Active Recovery":{Icon:HeartHandshake,color:"#6ee7b7",photo:"/news/articles/editorial-2026-11-07-community-walking-friend.jpg"},
    "Warm-ups & Cooldowns":{Icon:Timer,color:"#fb923c",photo:"/onboarding-workout-focus-photo.jpg"},
    "Balance & Stability":{Icon:PersonStanding,color:"#fbbf24",photo:"/onboarding-equipment-bands.jpg"},
    "Relaxation & Breathing":{Icon:Wind,color:"#93c5fd",photo:"/news/sleep-recovery.jpg"},
    "Sleep & Rest":{Icon:BedDouble,color:"#c084fc",photo:"/news/sleep-recovery.jpg"},
    "Nutrition Foundations":{Icon:Apple,color:"#4ade80",photo:"/news/balanced-nutrition.jpg"},
    "Fat Loss":{Icon:Flame,color:"#fb7185",photo:"/news/balanced-nutrition.jpg"},
    "Muscle Gain":{Icon:BicepsFlexed,color:"#c084fc",photo:"/news/balanced-nutrition.jpg"},
    "Weight Maintenance":{Icon:Scale,color:"#93c5fd",photo:"/news/balanced-nutrition.jpg"},
    "Training Fuel & Performance":{Icon:Activity,color:"#fbbf24",photo:"/news/balanced-nutrition.jpg"},
    "Meal Planning & Preparation":{Icon:ShoppingBasket,color:"#fb923c",photo:"/news/balanced-nutrition.jpg"},
    Hydration:{Icon:Droplets,color:"#38bdf8",photo:"/news/balanced-nutrition.jpg"},
  };
  const categories=allowedLabels.map(label=>({label,...categoryArtwork[label]}));
  const categoryGroups=[{title:`All ${programType.toLowerCase()} categories`,color:programType==="Strength"?"#c084fc":programType==="Cardio"?"#fb923c":programType==="Recovery"?"#2dd4bf":"#4ade80",Icon:programType==="Strength"?Dumbbell:programType==="Cardio"?Activity:programType==="Recovery"?HeartHandshake:Apple,labels:allowedLabels}];
  const baseOverviewGroups=recommendedCategories.length?[{title:"Recommended",color:"#fbbf24",Icon:Sparkles,labels:recommendedCategories},...categoryGroups]:categoryGroups;
  const groupedCategories=categoryGroups.flatMap(group=>group.labels.map(label=>categories.find(category=>category.label===label)!));
  const previewRail=useRef<HTMLDivElement>(null);
  const [previewRows,setPreviewRows]=useState(2);
  const [previewColumns,setPreviewColumns]=useState(2);
  const overviewGroups=baseOverviewGroups.flatMap(group=>Array.from({length:Math.ceil(group.labels.length/(previewRows*previewColumns))},(_,page)=>({...group,page,labels:group.labels.slice(page*previewRows*previewColumns,(page+1)*previewRows*previewColumns)})));
  const [previewCardHeight,setPreviewCardHeight]=useState(120);
  const [previewEdges,setPreviewEdges]=useState({left:false,right:false});
  const updatePreviewEdges=()=>{const el=previewRail.current;if(el)setPreviewEdges({left:el.scrollLeft>2,right:el.scrollLeft+el.clientWidth<el.scrollWidth-2});};
  useLayoutEffect(()=>{
    const el=previewRail.current;if(!el)return;
    const dialog=el.closest("dialog");
    const measure=()=>{const bottom=Math.min(window.innerHeight,dialog?.getBoundingClientRect().bottom || window.innerHeight);const footer=el.parentElement?.querySelector<HTMLElement>("[data-category-selection-footer]");const heading=el.querySelector("h3")?.getBoundingClientRect().height || 32;const arrows=el.nextElementSibling?.getBoundingClientRect().height || 36;const available=bottom-el.getBoundingClientRect().top-heading-arrows-(footer?.getBoundingClientRect().height || 72)-54;setPreviewColumns(Math.max(2,Math.min(4,Math.ceil(allowedLabels.length/2),Math.floor(el.clientWidth/160))));setPreviewRows(2);setPreviewCardHeight(Math.max(68,Math.min(148,Math.floor((available-8)/2))));updatePreviewEdges();};
    const observer=new ResizeObserver(measure);observer.observe(el);const footer=el.parentElement?.querySelector<HTMLElement>("[data-category-selection-footer]");if(footer)observer.observe(footer);if(dialog)observer.observe(dialog);measure();window.addEventListener("resize",measure);return()=>{observer.disconnect();window.removeEventListener("resize",measure);};
  },[browsingCategories]);
  useLayoutEffect(()=>{updatePreviewEdges();},[previewRows,previewCardHeight]);
  useLayoutEffect(()=>{if(browsingCategories)previewRail.current?.scrollTo({left:0,behavior:"instant"});},[directions.join("|"),programType,browsingCategories]);
  const pagePreview=(direction:number)=>{const el=previewRail.current;if(el)el.scrollBy({left:direction*el.clientWidth,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};
  const [categoryPickerOpen,setCategoryPickerOpen]=useState(false);
  const [filterMenuOpen,setFilterMenuOpen]=useState(false);
  const filterMenu=useRef<HTMLDivElement>(null);
  const filterPopup=useRef<HTMLDivElement>(null);
  const [filterPosition,setFilterPosition]=useState({left:8,bottom:8,width:320,maxHeight:300});
  useLayoutEffect(()=>{
    if(!filterMenuOpen)return;
    const place=()=>{const rect=filterMenu.current?.getBoundingClientRect();if(rect)setFilterPosition({left:Math.max(8,rect.left),bottom:window.innerHeight-rect.top+6,width:Math.min(rect.width,window.innerWidth-16),maxHeight:Math.max(80,rect.top-14)});};
    place();window.addEventListener("resize",place);window.addEventListener("scroll",place,true);
    return()=>{window.removeEventListener("resize",place);window.removeEventListener("scroll",place,true);};
  },[filterMenuOpen]);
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
    const outside=(event:PointerEvent)=>{if(!filterMenu.current?.contains(event.target as Node)&&!filterPopup.current?.contains(event.target as Node)&&!(event.target as Element).closest?.("[data-program-filter-options]"))setFilterMenuOpen(false);};
    const escape=(event:KeyboardEvent)=>{if((event.target as Element).closest?.("[data-program-filter-options]"))return;if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setFilterMenuOpen(false);filterMenu.current?.querySelector<HTMLButtonElement>("button")?.focus();}};
    document.addEventListener("pointerdown",outside,true);document.addEventListener("keydown",escape,true);
    return()=>{document.removeEventListener("pointerdown",outside,true);document.removeEventListener("keydown",escape,true);};
  },[filterMenuOpen]);
  useEffect(()=>{setFilters(initialCategories ?? recommendedCategories);setBrowsingCategories(!startInResults);const first=groupedCategories.findIndex(item=>recommendedCategories.includes(item.label));highlightCategory(first<0?0:first);},[directions.join("|"),programType]);
  const [programs,setPrograms]=useState<Array<{program_id:string;version:number;title:string;weeks:number;sessionsPerWeek?:number;workoutCount?:number;difficulty?:number;intensity?:number;totalLevels:number;status:string;category?:string;goal?:string;equipment?:string[];audience?:string;sessionMinutes?:number;experience?:string;split?:string;emphasis?:string[];bodyFocus?:string[];specializedNeeds?:string[]}>>([]);
  const [plan,setPlan]=useState<SharedProgram|null>(null);
  const [selected,setSelected]=useState<string>("");
  const [message,setMessage]=useState("Loading shared plans…");
  const emptyDetails={body:"all",experience:"all",equipment:"all",sessionLength:"all",specialized:"all",split:"all",effort:"all",setting:"all",sessionUse:"all",intensity:"all",dietary:"all",prep:"all",budget:"all",tracking:"all"};
  const [detailFilters,setDetailFilters]=useState(emptyDetails);
  const domainDetailFields:Record<string,Array<{key:keyof typeof emptyDetails;label:string;values:string[]}>>={
    Cardio:[{key:"effort",label:"Training style",values:["Steady effort","Intervals"]},{key:"setting",label:"Setting",values:["Indoor","Outdoor"]}],
    Recovery:[{key:"sessionUse",label:"Routine use",values:["Standalone","Session add-on"]},{key:"intensity",label:"Movement intensity",values:["Gentle","Moderate"]}],
    Nutrition:[{key:"dietary",label:"Dietary preferences",values:["Vegetarian","Vegan","Gluten-free","Dairy-free"]},{key:"prep",label:"Preparation",values:["Quick meals","Batch preparation"]},{key:"budget",label:"Budget",values:["Budget-friendly"]},{key:"tracking",label:"Tracking approach",values:["Habits","Portions","Calories & macros"]}],
  };

  useEffect(()=>{setDetailFilters(emptyDetails);setSelected("");setPlan(null);},[programType]);
  const [catalogFilters,setCatalogFilters]=useState<CatalogFilters>({duration:"all",frequency:"all",search:"",sort:"recommended"});
  const updateCatalogFilter=(key:keyof CatalogFilters,value:string)=>setCatalogFilters(current=>({...current,[key]:value}));
  useEffect(()=>{if(targetDays===undefined)setCatalogFilters(current=>({...current,duration:current.duration==="goal"?"all":current.duration,sort:current.sort==="closest"?"name":current.sort}));},[targetDays]);
  useEffect(()=>{
    let active=true;
    void (async()=>{
      const [shared,previews]=await Promise.allSettled([
        supabase.from("fitness_program_versions").select("program_id,version,title:definition->>title,category:definition->>category,dietaryPreferences:definition->dietaryPreferences,equipment:definition->equipment,audience:definition->>audience,goal:definition->>goal,weeks:definition->weeks,sessionsPerWeek:definition->sessionsPerWeek,totalLevels:definition->totalLevels,status:definition->>status").order("program_id"),
        fetch("/api/program-catalog").then(response=>{if(!response.ok)throw new Error("Preview catalog unavailable");return response.json();}),
      ]);
      if(!active)return;
      const latest=new Map<string,(typeof programs)[number]>();
      const previewRows=previews.status==="fulfilled"?previews.value.programs:[];
      for(const row of previewRows || [])latest.set(row.program_id,row);
      const sharedRows=shared.status==="fulfilled"&&!shared.value.error?shared.value.data:[];
      for(const row of sharedRows || []){const p=row as unknown as (typeof programs)[number];if(!latest.has(p.program_id)||latest.get(p.program_id)!.version<=p.version)latest.set(p.program_id,{...(latest.get(p.program_id)?.version===p.version?latest.get(p.program_id):{}),...p});}
      setPrograms([...latest.values()].map(program=>({...programFilterMetadata(program),...program,difficulty:programDifficulty(program),...(programIntensity(program)!==null?{intensity:programIntensity(program)!}:{})})));
      const sharedFailed=shared.status==="rejected"||Boolean(shared.value.error);
      setMessage(sharedFailed?"Shared programs could not be loaded. Review previews are shown; your saved plan has not changed.":previews.status==="rejected"?"Additional review previews could not be loaded.":latest.size?"":"No programs available yet.");
    })();
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{setSelected("");setPlan(null);},[filters.join("|"),targetDays,catalogFilters.duration,catalogFilters.frequency,catalogFilters.search]);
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
  const categoryVisual=(program:CatalogProgram)=>categories.find(category=>category.label===programCategory(program).label) || categories[0];
  const overviewPhoto=(label:string)=>categoryArtwork[label].photo;
  const detailVisual=plan?categoryVisual(plan):null;
  const categoryMatches=programs.filter(program=>matchesProgramCategory(program,programType,filters)&&matchesProgramDetails(program,detailFilters));
  const matching=filterCatalog(categoryMatches,catalogFilters,targetDays,preferredIntensity,priorityAreas,preferredWeeklySessions);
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
  const activeFilterCount=Object.values(detailFilters).filter(value=>value!=="all").length+[catalogFilters.duration!=="all",catalogFilters.frequency!=="all",Boolean(catalogFilters.search.trim())].filter(Boolean).length;
  return <section className="py-2 text-white" aria-label="Program catalogue">
    {categoryInfo && createPortal(<dialog className={filterStyles.categoryInfoDialog} style={{"--category-color":categoryArtwork[categoryInfo]?.color || "#fbbf24"} as import("react").CSSProperties} aria-label={`About ${categoryInfo}`} ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={()=>setCategoryInfo(null)}><button type="button" className={filterStyles.categoryInfoClose} aria-label="Close category information" onClick={()=>setCategoryInfo(null)}><X aria-hidden="true"/></button><h2>{(()=>{const Icon=categoryArtwork[categoryInfo]?.Icon || Info;return <Icon aria-hidden="true"/>;})()}{categoryInfo}</h2><p>{categoryDescriptions[categoryInfo]}</p></dialog>,document.body)}
    {browsingCategories ? <div><div ref={previewRail} className={filterStyles.categoryPreview} style={{"--preview-card-height":`${previewCardHeight}px`} as import("react").CSSProperties} onScroll={updatePreviewEdges} role="group" aria-label="Choose a program category">{overviewGroups.map(group=><section className={filterStyles.categoryGroup} key={`${group.title}-${"page" in group?group.page:0}`} aria-label={group.title} style={{"--group-color":group.color} as import("react").CSSProperties}><h3><group.Icon aria-hidden="true"/>{group.title}</h3><div className={filterStyles.previewGroupCards} style={{gridTemplateRows:`repeat(${previewRows},var(--preview-card-height))`,gridTemplateColumns:`repeat(${previewColumns},minmax(0,1fr))`}}>{group.labels.map(label=>{const {Icon,color}=categories.find(category=>category.label===label)!;const index=groupedCategories.findIndex(category=>category.label===label);const count=programs.filter(program=>matchesProgramCategory(program,programType,[label])).length;return <div key={label} className={filterStyles.categoryTile} style={{"--category-color":color} as import("react").CSSProperties}><button type="button" aria-label={`${label}, ${count} programs`} aria-pressed={filters.includes(label)} data-goal-category={recommendedCategories.includes(label)} onClick={()=>{setHighlightedCategory(index);changeFilters(filters.includes(label)?filters.filter(item=>item!==label):[...filters,label]);}} style={{"--category-color":color} as import("react").CSSProperties}><img className={filterStyles.overviewCategoryPhoto} src={overviewPhoto(label)} alt="" loading="lazy"/><span className={filterStyles.overviewCategoryHeading}><Icon aria-hidden="true"/><strong>{label}</strong></span>{recommendedCategories.includes(label) && <small className={filterStyles.goalCategoryLabel}><Sparkles className={filterStyles.goalCategoryIcon} aria-hidden="true"/><span>Goal</span><span>category</span></small>}</button><button type="button" className={filterStyles.categoryInfoButton} aria-label={`About ${label}`} aria-haspopup="dialog" onClick={()=>setCategoryInfo(label)}><Info aria-hidden="true"/></button><small className={filterStyles.categoryCount}>{count} {count===1?"program":"programs"}</small></div>;})}</div></section>)}</div><nav className={filterStyles.arrows} aria-label="Browse program category pages"><button type="button" aria-label="Previous category page" disabled={!previewEdges.left} onClick={()=>pagePreview(-1)}><ChevronLeft aria-hidden="true"/></button><button type="button" aria-label="Next category page" disabled={!previewEdges.right} onClick={()=>pagePreview(1)}><ChevronRight aria-hidden="true"/></button></nav><div data-category-selection-footer className={filterStyles.previewSelectionFooter}>
      <div className={filterStyles.selectedCategoryIcons} aria-label="Selected categories">{categories.filter(category=>filters.includes(category.label)).map(({label,Icon,color})=><button type="button" key={label} title={`Remove ${label}`} aria-label={`Remove ${label} category`} onClick={()=>changeFilters(filters.filter(category=>category!==label))} style={{"--category-color":color} as import("react").CSSProperties}><Icon aria-hidden="true"/><CategoryIndicatorParticles/></button>)}</div>
      <button type="button" className={filterStyles.categoryContinue} aria-label="View programs in selected categories" disabled={!filters.length} onClick={()=>setBrowsingCategories(false)}><span>Proceed</span><ChevronRight aria-hidden="true"/></button>
    </div></div> : <>
    <nav className={filterStyles.categorySelectionBar} aria-label="Selected program categories">
      <button type="button" className={filterStyles.backCategories} onClick={()=>{setCategoryPickerOpen(false);setFilterMenuOpen(false);setBrowsingCategories(true);}}><ChevronLeft aria-hidden="true"/>Back to categories</button>

    </nav>
    <div ref={categoryPicker} className={filterStyles.categoryPicker}>
      <div className={filterStyles.categoryControlRow}>
      <button type="button" className={filterStyles.categoryPickerTrigger} aria-label="Choose program categories" aria-expanded={categoryPickerOpen} onClick={()=>{setCategoryPickerOpen(open=>!open);setFilterMenuOpen(false);}} style={{"--category-color":"#a5f3fc"} as import("react").CSSProperties}><LayoutGrid aria-hidden="true"/><ChevronRight aria-hidden="true" data-open={categoryPickerOpen}/></button>
      <div className={filterStyles.selectedCategoryIcons}>{categories.filter(category=>filters.includes(category.label)).map(({label,Icon,color})=><button type="button" key={label} title={`Remove ${label}`} aria-label={`Remove ${label} category`} onClick={()=>changeFilters(filters.filter(category=>category!==label))} style={{"--category-color":color} as import("react").CSSProperties}><Icon aria-hidden="true"/><CategoryIndicatorParticles/></button>)}</div>
      </div>
      {categoryPickerOpen && createPortal(<div ref={categoryPopup} className={filterStyles.categoryPickerPopup} style={{"--category-popup-top":`${categoryPopupTop}px`} as import("react").CSSProperties} role="region" aria-label="Program category selector">
    <div ref={categoryRail} className={filterStyles.rail} onScroll={updateCategoryEdges} role="group" aria-label="Filter program categories">{categoryGroups.map(group=><section className={filterStyles.categoryGroup} key={`${group.title}-${"page" in group?group.page:0}`} aria-label={group.title} style={{"--group-color":group.color} as import("react").CSSProperties}><h3><group.Icon aria-hidden="true"/>{group.title}</h3><div className={filterStyles.filterGroupCards}>{group.labels.map(label=>{const {Icon,color}=categories.find(category=>category.label===label)!;const index=groupedCategories.findIndex(category=>category.label===label);return <button key={label} data-category-index={index} type="button" aria-pressed={filters.includes(label)} data-highlighted={highlightedCategory===index} onClick={()=>{highlightCategory(index);changeFilters(filters.includes(label)?filters.filter(item=>item!==label):[...filters,label]);}} style={{"--category-color":color} as import("react").CSSProperties}><Icon aria-hidden="true"/><span>{label}</span><small className={filterStyles.categoryCount}>({programs.filter(program=>matchesProgramCategory(program,programType,[label])).length})</small></button>;})}</div></section>)}</div>
    <nav className={filterStyles.arrows} aria-label="Highlight program category"><button type="button" aria-label="Previous program category" disabled={!categoryEdges.left} onClick={()=>scrollCategories(-1)}><ChevronLeft aria-hidden="true"/></button><button type="button" aria-label="Next program category" disabled={!categoryEdges.right} onClick={()=>scrollCategories(1)}><ChevronRight aria-hidden="true"/></button></nav>
      </div>,categoryPicker.current?.closest("dialog") || document.body)}
    </div>
    <div ref={filterMenu} className={filterStyles.catalogFilters}>
      <button type="button" className={filterStyles.filterMenuTrigger} aria-label="Filter and sort programs" aria-expanded={filterMenuOpen} aria-controls="program-filter-popup" onClick={()=>{setFilterMenuOpen(open=>!open);setCategoryPickerOpen(false);}}><SlidersHorizontal aria-hidden="true"/><span>Filter & sort{activeFilterCount?` (${activeFilterCount})`:""}</span><small>{matching.length} programs</small><ChevronRight aria-hidden="true"/></button>
      {filterMenuOpen && createPortal(<div ref={filterPopup} style={{position:"fixed",top:"auto",right:"auto",left:filterPosition.left,bottom:filterPosition.bottom,width:filterPosition.width,maxHeight:filterPosition.maxHeight,zIndex:100,boxSizing:"border-box"}} id="program-filter-popup" className={filterStyles.filterMenuPopup} role="region" aria-label="Program filters and sorting"><header className={filterStyles.filterMenuHeading}><span><SlidersHorizontal aria-hidden="true"/>Refine programs</span><small aria-live="polite">{matching.length} results</small></header><div className={filterStyles.catalogFilterFields}>
        <label><span><ArrowDownUp aria-hidden="true"/>Sort by</span><ProgramFilterSelect label="Sort programs" value={catalogFilters.sort} color="#67e8f9" onChange={value=>updateCatalogFilter("sort",value)} options={[{value:"recommended",label:"Recommended for me"},...(targetDays!==undefined?[{value:"closest",label:"Closest to goal timeline"}]:[]),{value:"shortest",label:"Shortest first"},{value:"longest",label:"Longest first"},{value:"fewest",label:"Fewest sessions per week"},{value:"name",label:"Name A–Z"}]}/></label>
        <label><span><Clock3 aria-hidden="true"/>Duration</span><ProgramFilterSelect label="Program duration" value={catalogFilters.duration} color="#fbbf24" onChange={value=>updateCatalogFilter("duration",value)} options={[{value:"all",label:"Any duration"},...(targetDays!==undefined?[{value:"goal",label:"Within 2 weeks of my goal"}]:[]),{value:"short",label:"Up to 4 weeks"},{value:"medium",label:"5–8 weeks"},{value:"long",label:"9–12 weeks"},{value:"extended",label:"13+ weeks"}]}/></label>
        <label><span><CalendarDays aria-hidden="true"/>Weekly sessions</span><ProgramFilterSelect label="Program sessions per week" value={catalogFilters.frequency} color="#a78bfa" onChange={value=>updateCatalogFilter("frequency",value)} options={[{value:"all",label:"Any schedule"},{value:"1",label:"1 session"},{value:"2",label:"2 sessions"},{value:"3",label:"3 sessions"},{value:"4",label:"4 sessions"},{value:"5",label:"5 sessions"},{value:"6",label:"6 sessions"},{value:"7",label:"7 sessions"}]}/></label>
        {programType==="Strength" && <label><span><LayoutGrid aria-hidden="true"/>Training split</span><ProgramFilterSelect label="Training split" value={detailFilters.split} onChange={value=>setDetailFilters(current=>({...current,split:value}))} color="#c084fc" options={["all","Full body","Upper / Lower","Push / Pull / Legs","Upper body","Lower body","Core","Mixed split"].map(value=>({value,label:value==="all"?"Any training split":value}))}/></label>}
        {(programType==="Strength" || programType==="Recovery") && <label><span><PersonStanding aria-hidden="true"/>Body focus</span><ProgramFilterSelect label="Body focus" value={detailFilters.body} onChange={value=>setDetailFilters(current=>({...current,body:value}))} color="#c084fc" options={["all","Whole body","Upper body","Lower body","Chest","Back","Shoulders","Arms","Glutes","Legs","Core"].map(value=>({value,label:value==="all"?"Any body focus":value}))}/></label>}
        <label><span><TrendingUp aria-hidden="true"/>Experience</span><ProgramFilterSelect label="Program experience" value={detailFilters.experience} onChange={value=>setDetailFilters(current=>({...current,experience:value}))} color="#fbbf24" options={["all","Beginner","Intermediate","Advanced"].map(value=>({value,label:value==="all"?"Any experience":value}))}/></label>
        <label><span><Clock3 aria-hidden="true"/>Session length</span><ProgramFilterSelect label="Session length" value={detailFilters.sessionLength} onChange={value=>setDetailFilters(current=>({...current,sessionLength:value}))} color="#93c5fd" options={[{value:"all",label:"Any session length"},{value:"short",label:"Under 30 minutes"},{value:"medium",label:"30–45 minutes"},{value:"long",label:"Over 45–60 minutes"},{value:"extended",label:"Over 60 minutes"}]}/></label>
        {programType!=="Nutrition" && <label><span><Dumbbell aria-hidden="true"/>Equipment</span><ProgramFilterSelect label="Program equipment" value={detailFilters.equipment} onChange={value=>setDetailFilters(current=>({...current,equipment:value}))} color="#2dd4bf" options={[{value:"all",label:"Any equipment"},{value:"bodyweight",label:"Bodyweight"},{value:"band",label:"Bands"},{value:"dumbbell",label:"Dumbbells"},{value:"barbell",label:"Barbell"},{value:"machine",label:"Machines"}]}/></label>}
        <label><span><Accessibility aria-hidden="true"/>Specialized needs</span><ProgramFilterSelect label="Specialized needs" value={detailFilters.specialized} onChange={value=>setDetailFilters(current=>({...current,specialized:value}))} color="#f9a8d4" options={[{value:"all",label:"No specialized filter"},{value:"prenatal",label:"Prenatal"},{value:"postnatal",label:"Postnatal"},{value:"older",label:"Older adults"},{value:"adaptive",label:"Adaptive training"}]}/></label>
        {(domainDetailFields[programType] || []).map(field=><label key={field.key}><span><SlidersHorizontal aria-hidden="true"/>{field.label}</span><ProgramFilterSelect label={field.label} value={detailFilters[field.key]} color="#6ee7b7" onChange={value=>setDetailFilters(current=>({...current,[field.key]:value}))} options={[{value:"all",label:"Any"},...field.values.map(value=>({value,label:value}))]}/></label>)}
        <label className={filterStyles.filterSearch}><span><Search aria-hidden="true"/>Find a program</span><input type="search" aria-label="Search programs" placeholder="Program name" value={catalogFilters.search} onChange={event=>updateCatalogFilter("search",event.target.value)}/></label>
      </div>
    {catalogFilters.sort==="recommended" && (priorityAreas.length>0 || preferredIntensity!==null) && <p className={filterStyles.timelineNotice}>{priorityAreas.length>0?`${priorityAreas.join(", ")} priority first · `:""}{preferredIntensity!==null?`Intensity match (${preferredIntensity}/10) · `:""}{preferredWeeklySessions?`${preferredWeeklySessions} sessions/week match · `:""}Closest goal timeline next</p>}
      {targetDays!==undefined&&<p className={filterStyles.timelineNotice}>Goal timeline: {Number((targetDays/7).toFixed(1))} weeks. Timeline matching allows two weeks either side.</p>}
      <p className={filterStyles.timelineNotice}>Filters use recorded program details. Programs with unknown details are excluded when that filter is selected.</p>
      <footer className={filterStyles.filterMenuActions}><button type="button" className={filterStyles.filterMenuReset} onClick={()=>{setDetailFilters(emptyDetails);setCatalogFilters({duration:"all",frequency:"all",search:"",sort:"recommended"});}}><RotateCcw aria-hidden="true"/>Reset</button><button type="button" className={filterStyles.filterMenuDone} onClick={()=>setFilterMenuOpen(false)}><Check aria-hidden="true"/>Done</button></footer>
      </div>,filterMenu.current?.closest("dialog") || document.body)}
    </div>
    {message==="Loading program…" ? createPortal(<dialog className={filterStyles.programLoadingDialog} aria-label="Loading program" aria-busy="true" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={event=>event.preventDefault()}><span className={filterStyles.programLoadingSpinner} aria-hidden="true"/><p role="status">Loading program…</p></dialog>,document.body) : message&&<p role="status" className="mt-3 text-sm">{message}</p>}
    <div ref={programRail} className={filterStyles.programPages} aria-label="Program result pages" onScroll={event=>{const rail=event.currentTarget;if(programPageTimer.current)clearTimeout(programPageTimer.current);programPageTimer.current=setTimeout(()=>{setProgramPage(Math.max(0,Math.min(programPageCount-1,Math.round(rail.scrollLeft/rail.clientWidth))));},120);}} style={{"--program-columns":programColumns,"--program-card-height":`${programCardHeight}px`} as import("react").CSSProperties}>{programPages.map((page,pageIndex)=><div className={filterStyles.programGrid} key={pageIndex} role="group" aria-label={`Program page ${pageIndex+1}`}>{page.map(p=>{
      const visual=categoryVisual(p),Icon=visual.Icon,photo=programPhoto(p),difficulty=programDifficulty(p);
      const comparison=programTimelineNote(Number(p.weeks),targetDays),offset=programTimelineOffset(Number(p.weeks),targetDays);
      return <div key={p.program_id} className={filterStyles.programCardWrap}><button type="button" aria-pressed={selected===p.program_id} onClick={()=>{if(selected===p.program_id)return;setPlan(null);setMessage("Loading program…");setSelected(p.program_id);}} className={filterStyles.programCard} style={{"--category-color":visual.color} as import("react").CSSProperties}>
        <img className={filterStyles.programPhoto} src={photo.src} alt={photo.alt} loading="lazy"/><Icon aria-hidden="true"/><span className={filterStyles.programCategory}>{visual.label}</span><strong>{p.title}</strong>
        <span className={filterStyles.programFacts}><span className={filterStyles.programDuration}>{p.weeks}-week program{offset!=="" && <span className={offset.startsWith("+")?filterStyles.timelineLonger:offset.startsWith("−")?filterStyles.timelineShorter:undefined} title={comparison} aria-label={comparison}> ({offset})</span>}</span>{p.split && <span className={filterStyles.programSplit} title="Based on scheduled workouts; muscle emphasis is separate.">Split: {p.split}{p.emphasis?.length?` · ${p.emphasis.join(" + ")} emphasis`:""}</span>}<span>{p.sessionsPerWeek!==undefined&&p.sessionsPerWeek>0?`${p.sessionsPerWeek}× per week`:p.sessionsPerWeek===0?"Daily practices":"Schedule not specified"}</span></span>
        <span className={filterStyles.programRatingRow}><span className={filterStyles.programDifficulty} role="meter" aria-label="Program difficulty" aria-valuemin={1} aria-valuemax={10} aria-valuenow={difficulty} title="Individual editorial rating for this program’s exercise complexity and overall demands. Intended intensity is matched separately to your profile preference."><svg viewBox="0 0 40 40" aria-hidden="true">{Array.from({length:10},(_,index)=><circle key={index} cx="20" cy="20" r="16" fill="none" pathLength="100" stroke={index<difficulty?(difficulty>=7?"#fb7185":difficulty>=4?"#fbbf24":"#6ee7b7"):"#ffffff18"} strokeWidth="3" strokeDasharray="7 93" strokeDashoffset={-index*10} transform="rotate(-90 20 20)"/>)}<text x="20" y="23" textAnchor="middle">{difficulty}</text></svg><span>Difficulty<small>{difficulty}/10</small></span></span><span className={filterStyles.programRating} aria-label="Not yet rated"><span aria-hidden="true">{Array.from({length:5},(_,index)=><Star key={index}/>)}</span><small>Not yet rated</small></span></span>
      </button><button type="button" className={filterStyles.programFavorite} aria-label={`${favorites.includes(`program:${p.program_id}`)?"Remove from":"Add to"} favorites: ${p.title}`} aria-pressed={favorites.includes(`program:${p.program_id}`)} onClick={()=>toggleProgramFavorite(p.program_id)}><Heart aria-hidden="true"/></button></div>;
    })}</div>)}</div>
    {programPageCount>0&&<nav className={filterStyles.programPagination} aria-label="Program pages"><button type="button" aria-label="Previous program page" disabled={programPage===0} onClick={()=>goToProgramPage(programPage-1)}><ChevronLeft aria-hidden="true"/></button><span aria-live="polite">Page {programPage+1} of {programPageCount}</span><button type="button" aria-label="Next program page" disabled={programPage>=programPageCount-1} onClick={()=>goToProgramPage(programPage+1)}><ChevronRight aria-hidden="true"/></button></nav>}

    {!message && programs.length>0 && !matching.length && <p className="text-sm text-slate-400">No programs match these filters yet. Try another category or reset the filters. Specialized filters include only programs explicitly designed for that need.</p>}
    {plan&&detailVisual&&<div className={`mt-5 space-y-3 pt-4 ${filterStyles.programDetail}`} style={{"--category-color":detailVisual.color} as import("react").CSSProperties}>
      <h3 className={filterStyles.programDetailTitle}><detailVisual.Icon aria-hidden="true"/>{plan.title}</h3>{onChoose && <button type="button" className="text-sm font-bold text-cyan-200 underline" onClick={()=>onChoose(plan)}>Choose this program</button>}<p>{plan.goal}</p><p className="text-sm text-slate-400">{plan.audience}</p>
      <p className="text-sm">{plan.activities.filter(activity=>activity.kind==="workout").length} scheduled workouts · {plan.weeks}-week program · {plan.sessionsPerWeek} sessions per week</p>
      {plan.dietaryPreferences.length>0&&<p className="text-sm">Diet options: {plan.dietaryPreferences.join(", ")}. {plan.nutritionPolicy}</p>}
      <details><summary className="cursor-pointer text-cyan-200">Schedule & signals</summary><ol className="mt-3 max-h-96 space-y-3 overflow-y-auto">{plan.activities.map(a=><li key={a.id} className="rounded-xl bg-white/5 p-3"><b>Week {a.week} · Day {a.day} — {a.title}</b><p className="mt-1 text-sm">{a.prescription}</p>{a.exercises?.map(e=><p key={e.name} className="text-sm text-slate-300">{e.name} · {e.sets} × {e.reps} · {e.restSeconds}s rest</p>)}<p className="mt-2 text-xs text-cyan-200">{a.signal.action} · {a.points} progress points</p></li>)}</ol></details>
      <details><summary className="cursor-pointer text-cyan-200">Level rewards</summary><ol className="mt-3 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">{plan.rewards.map(r=><li key={r.id} className="rounded-xl bg-white/5 p-3 text-sm">Level {r.level}<br/>{r.kind==="currency"?`${r.amount} ${r.asset}`:r.name}{r.fulfillment==="design"&&<span className="block text-xs text-amber-200">Asset in design</span>}</li>)}</ol></details>
      {plan.status==="review"&&<p className="text-sm text-amber-200">Preview only while the program and milestone assets are reviewed. Your current plan and progress stay unchanged.</p>}
    </div>}
    </>}
  </section>;
}

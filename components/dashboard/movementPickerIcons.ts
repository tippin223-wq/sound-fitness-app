import {ArrowDownToLine,CornerDownRight,Footprints,ArrowUpToLine,MoveUp,ArrowUpFromLine,CornerDownLeft,MoveHorizontal,Minimize2,RotateCw,RotateCcw,ArrowUp,ArrowDown,Dumbbell,ArrowUpRight,Expand,MoveUpRight,Rows3,ArrowDownToDot,MoveDownLeft,UnfoldHorizontal,BicepsFlexed,MoveDown,Hand,Pointer,RefreshCw,Undo2,Redo2,ScanLine,Rotate3d,LockKeyhole,ChevronsDown,Shield,PanelLeft,Briefcase,Accessibility,ChevronsUp,PersonStanding,Send,StretchHorizontal,Wind,ChevronDown,ChevronUp,Orbit,Layers,LayoutGrid,type LucideIcon} from 'lucide-react';
// Distinct glyphs for the canonical movement cards, never body-region labels.
export const movementPickerIcons:Record<string,LucideIcon>={
 'core-squat':ArrowDownToLine,'core-hinge':CornerDownRight,'core-lunge':Footprints,'core-step-up':ArrowUpToLine,'core-hip-thrust-bridge':MoveUp,
 'core-knee-extension':ArrowUpFromLine,'core-knee-flexion':CornerDownLeft,'core-hip-abduction':MoveHorizontal,'core-hip-adduction':Minimize2,
 'core-hip-internal-rotation':RotateCw,'core-hip-external-rotation':RotateCcw,'core-calf-raise':ArrowUp,'core-tibialis-raise':ArrowDown,
 'core-chest-press':Dumbbell,'core-shoulder-press':ArrowUpRight,'core-chest-fly':Expand,'core-lateral-raise':MoveUpRight,
 'core-row':Rows3,'core-vertical-pull':ArrowDownToDot,'core-pullover':MoveDownLeft,'core-reverse-fly':UnfoldHorizontal,
 'core-curl':BicepsFlexed,'core-triceps-extension':MoveDown,'core-wrist-flexion':Hand,'core-wrist-extension':Pointer,'core-wrist-rotation':RefreshCw,
 'core-shoulder-internal-rotation':Undo2,'core-shoulder-external-rotation':Redo2,'core-scapular-control':ScanLine,
 'core-rotation':Rotate3d,'core-anti-rotation':LockKeyhole,'core-flexion':ChevronsDown,'core-anti-extension':Shield,'core-anti-lateral-flexion':PanelLeft,
 'core-carry':Briefcase,'core-crawl':Accessibility,'core-jump':ChevronsUp,'core-sprint':PersonStanding,'core-throw':Send,'core-mobility':StretchHorizontal,
 'core-breathing-bracing':Wind,'core-neck-flexion':ChevronDown,'core-neck-extension':ChevronUp,'core-neck-rotation':Orbit,'core-integrated-movement':Layers,
 all:LayoutGrid,
};

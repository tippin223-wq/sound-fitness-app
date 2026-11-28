"use client";
import {useSyncExternalStore,type ReactNode} from "react";
import {createPortal} from "react-dom";
const subscribe=()=>()=>{};
const clientSnapshot=()=>true;
const serverSnapshot=()=>false;
/** Escape transformed dashboard ancestors without changing the server markup. */
export default function ViewportPortal({children}:{children:ReactNode}) {
 const mounted=useSyncExternalStore(subscribe,clientSnapshot,serverSnapshot);
 return mounted?createPortal(children,document.body):children;
}

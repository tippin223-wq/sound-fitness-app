export default function ProfileNavigationArrow({direction="left",className}:{direction?:"left"|"right";className?:string}) {
 return <svg aria-hidden="true" viewBox="0 0 32 32" className={className} style={{transform:direction==="right"?"scaleX(-1)":undefined,overflow:"visible"}}><path d="M18 5 6 16l12 11v-7h9v-8h-9Z" transform="translate(0 2.5)" fill="currentColor" opacity=".35"/><path d="M18 5 6 16l12 11v-7h9v-8h-9Z" fill="currentColor" stroke="#e0f2fe" strokeWidth=".7"/><path d="m18 6-10 10h10v-3h8" fill="none" stroke="#ffffffaa" strokeWidth=".8"/></svg>;
}

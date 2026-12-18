import {Info} from "lucide-react";
import styles from "@/app/dashboard/training-plans/training-plans.module.css";

type Counts = {remaining:number|null;completed:number;missed:number|null};

export default function PlanProgressRow({counts,unit,onLedger}:{
  counts?:Counts;unit:"sessions"|"meals";onLedger?:()=>void;
}){
  return <span className={styles.planProgress}>
    {(["remaining","completed","missed"] as const).map(key=>
      <span key={key}>
        <b>{counts?.[key]??"—"}
          {key==="remaining"&&onLedger&&<button type="button" className={styles.sessionsLedgerInfo}
            aria-label="View full program session ledger" aria-haspopup="dialog" onClick={onLedger}><Info aria-hidden="true"/></button>}
        </b>
        <small>{unit} {key}</small>
      </span>
    )}
  </span>;
}

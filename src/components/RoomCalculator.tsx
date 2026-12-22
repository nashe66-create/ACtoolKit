import {useMemo,useState} from "react";
export type RoomSizingRecord={id:string;name:string;length:number;width:number;height:number;people:number;printers:number;computers:number;coffeeMachines:number;area:number;volume:number;emptyWatts:number;additionalWatts:number;totalWatts:number;capacityKw:number};
export type RoomSizingContext={systemKind:"Single-split"|"Multi-split";rooms:RoomSizingRecord[]};
type RoomInput={id:string;name:string;length:string;width:string;height:string;people:string;printers:string;computers:string;coffeeMachines:string};
type Props={onUseSizing?:(sizing:RoomSizingContext)=>void;initialSizing?:RoomSizingContext|null};
const newRoom=(id:string):RoomInput=>({id,name:`Room ${id}`,length:"5",width:"5",height:"2.4",people:"0",printers:"0",computers:"0",coffeeMachines:"0"});
function calculate(room:RoomInput):RoomSizingRecord|null{
 const length=Number(room.length),width=Number(room.width),height=Number(room.height);
 if(![length,width,height].every(v=>Number.isFinite(v)&&v>0))return null;
 const quantities=[room.people,room.printers,room.computers,room.coffeeMachines].map(Number);
 if(!quantities.every(v=>Number.isFinite(v)&&v>=0&&Number.isInteger(v)))return null;
 const [people,printers,computers,coffeeMachines]=quantities;
 const area=length*width,volume=area*height,emptyWatts=volume*40;
 const additionalWatts=people*150+printers*250+computers*200+coffeeMachines*500,totalWatts=emptyWatts+additionalWatts;
 return {id:room.id,name:room.name.trim()||"Unnamed room",length,width,height,people,printers,computers,coffeeMachines,area,volume,emptyWatts,additionalWatts,totalWatts,capacityKw:totalWatts/1000};
}
export default function RoomCalculator({onUseSizing,initialSizing}:Props){
 const [systemKind,setSystemKind]=useState<"Single-split"|"Multi-split">(initialSizing?.systemKind??"Single-split");
 const [rooms,setRooms]=useState<RoomInput[]>(()=>initialSizing?.rooms.map(r=>({id:r.id,name:r.name,length:String(r.length),width:String(r.width),height:String(r.height),people:String(r.people),printers:String(r.printers),computers:String(r.computers),coffeeMachines:String(r.coffeeMachines)}))??[newRoom("1")]);
 const results=useMemo(()=>rooms.map(calculate),[rooms]);
 const totalCapacity=results.reduce((sum,r)=>sum+(r?.capacityKw??0),0);
 const update=(id:string,key:keyof RoomInput,value:string)=>setRooms(current=>current.map(r=>r.id===id?{...r,[key]:value}:r));
 const addRoom=()=>setRooms(current=>[...current,newRoom(String(Math.max(0,...current.map(r=>Number(r.id)||0))+1))]);
 const removeRoom=(id:string)=>setRooms(current=>current.length>1?current.filter(r=>r.id!==id):current);
 const activeResults=systemKind==="Single-split"?results.slice(0,1):results;
 const ready=activeResults.length>0&&activeResults.every((r):r is RoomSizingRecord=>r!==null);
 return <section className="panel">
  <div className="section-heading"><div><h2>Cooling capacity calculator</h2><p>Calculate each room separately before selecting equipment.</p></div><span>Preliminary estimate</span></div>
  <div className="selector-tabs"><button className={systemKind==="Single-split"?"active":""} onClick={()=>setSystemKind("Single-split")}>Single-split</button><button className={systemKind==="Multi-split"?"active":""} onClick={()=>setSystemKind("Multi-split")}>Multi-split</button></div>
  <p className="note">{systemKind==="Single-split"?"Size the room served by one indoor unit.":"Add each room that will be served by the Multi-Split system. Each room keeps its own load and indoor-unit requirement."}</p>
  {rooms.slice(0,systemKind==="Single-split"?1:undefined).map((room,index)=>{const result=results[index];return <div className="panel room-sizing-card" key={room.id}>
   <div className="section-heading"><div><h3>{systemKind==="Single-split"?"Room sizing":`Room ${index+1}`}</h3></div>{systemKind==="Multi-split"&&rooms.length>1&&<button onClick={()=>removeRoom(room.id)}>Remove room</button>}</div>
   <div className="filters"><label>Room name<input value={room.name} onChange={e=>update(room.id,"name",e.target.value)}/></label><label>Length (m)<input type="number" min="0.1" step="0.1" value={room.length} onChange={e=>update(room.id,"length",e.target.value)}/></label><label>Width (m)<input type="number" min="0.1" step="0.1" value={room.width} onChange={e=>update(room.id,"width",e.target.value)}/></label><label>Height (m)<input type="number" min="0.1" step="0.1" value={room.height} onChange={e=>update(room.id,"height",e.target.value)}/></label></div>
   <h3>Additional heat sources</h3><p className="note">Enter quantities for this room only.</p>
   <div className="filters"><label>People (150 W each)<input type="number" min="0" step="1" value={room.people} onChange={e=>update(room.id,"people",e.target.value)}/></label><label>Printers (250 W each)<input type="number" min="0" step="1" value={room.printers} onChange={e=>update(room.id,"printers",e.target.value)}/></label><label>Computers (200 W each)<input type="number" min="0" step="1" value={room.computers} onChange={e=>update(room.id,"computers",e.target.value)}/></label><label>Coffee machines (500 W each)<input type="number" min="0" step="1" value={room.coffeeMachines} onChange={e=>update(room.id,"coffeeMachines",e.target.value)}/></label></div>
   {result?<div className="calculator-result"><small>ROOM COOLING REQUIREMENT</small><h3>{result.capacityKw.toFixed(2)} kW</h3><p>{result.area.toFixed(1)} m² floor area · {result.volume.toFixed(1)} m³ room volume</p><div className="attribute"><span>Empty-room allowance</span><b>{Math.round(result.emptyWatts).toLocaleString("en-GB")} W</b></div><div className="attribute"><span>Additional heat sources</span><b>{Math.round(result.additionalWatts).toLocaleString("en-GB")} W</b></div><div className="attribute"><span>Total room load</span><b>{Math.round(result.totalWatts).toLocaleString("en-GB")} W</b></div></div>:<p className="warning">Enter positive room dimensions and whole, non-negative quantities for all heat sources.</p>}
  </div>})}
  {systemKind==="Multi-split"&&<button onClick={addRoom}>+ Add another room</button>}
  {systemKind==="Multi-split"&&ready&&<div className="calculator-result"><small>COMBINED ROOM LOAD — FOR CONTEXT ONLY</small><h3>{totalCapacity.toFixed(2)} kW</h3><p>{results.length} separately sized rooms. This total does not establish outdoor-unit compatibility.</p></div>}
  <button disabled={!ready} onClick={()=>{if(ready)onUseSizing?.({systemKind,rooms:activeResults as RoomSizingRecord[]})}}>Use room sizing in system selector →</button>
  <p className="note">Method from the AC Quick Selector workbook: room volume × 40 W/m³, plus people 150 W, printer 250 W, computer 200 W and coffee machine 500 W per item. This is preliminary guidance; an on-site engineer must verify the required capacity.</p>
 </section>
}
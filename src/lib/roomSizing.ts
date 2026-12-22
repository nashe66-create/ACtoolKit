export type RoomSizingInput={id:string;name:string;length:string;width:string;height:string;people:string;printers:string;computers:string;coffeeMachines:string};
export type RoomSizingRecord={id:string;name:string;length:number;width:number;height:number;people:number;printers:number;computers:number;coffeeMachines:number;area:number;volume:number;emptyWatts:number;additionalWatts:number;totalWatts:number;capacityKw:number};

export function calculateRoomSizing(room:RoomSizingInput):RoomSizingRecord|null{
 const length=Number(room.length),width=Number(room.width),height=Number(room.height);
 if(![length,width,height].every(v=>Number.isFinite(v)&&v>0))return null;
 const quantities=[room.people,room.printers,room.computers,room.coffeeMachines].map(Number);
 if(!quantities.every(v=>Number.isFinite(v)&&v>=0&&Number.isInteger(v)))return null;
 const [people,printers,computers,coffeeMachines]=quantities;
 const area=length*width,volume=area*height,emptyWatts=volume*40;
 const additionalWatts=people*150+printers*250+computers*200+coffeeMachines*500,totalWatts=emptyWatts+additionalWatts;
 return {id:room.id,name:room.name.trim()||"Unnamed room",length,width,height,people,printers,computers,coffeeMachines,area,volume,emptyWatts,additionalWatts,totalWatts,capacityKw:totalWatts/1000};
}

import test from "node:test";
import assert from "node:assert/strict";
import {calculateRoomSizing} from "../src/lib/roomSizing.ts";

const room=(overrides={})=>({id:"1",name:"Test room",length:"5",width:"5",height:"2.4",people:"0",printers:"0",computers:"0",coffeeMachines:"0",...overrides});

test("ACR-F01: empty room is 60m3 and 2.40kW",()=>{
 const r=calculateRoomSizing(room());
 assert.ok(r); assert.equal(r.volume,60); assert.equal(r.capacityKw,2.4);
});
test("ACR-F02: heat sources add 1,050W and total 3.45kW",()=>{
 const r=calculateRoomSizing(room({people:"2",printers:"1",computers:"1",coffeeMachines:"1"}));
 assert.ok(r); assert.equal(r.additionalWatts,1050); assert.equal(r.totalWatts,3450); assert.equal(r.capacityKw,3.45);
});
test("ACR-F03: 4x3x2.5m plus one person is 1.35kW",()=>{
 const r=calculateRoomSizing(room({length:"4",width:"3",height:"2.5",people:"1"}));
 assert.ok(r); assert.equal(r.volume,30); assert.equal(r.capacityKw,1.35);
});
test("rejects zero, negative, non-finite and missing dimensions",()=>{
 for(const value of ["","0","-1","NaN","Infinity"]) assert.equal(calculateRoomSizing(room({length:value})),null);
});
test("rejects negative, fractional and non-numeric heat-source quantities",()=>{
 for(const value of ["-1","1.5","abc","NaN","Infinity"]) assert.equal(calculateRoomSizing(room({people:value})),null);
});
test("retains unrounded capacity for matching",()=>{
 const r=calculateRoomSizing(room({length:"4.3",width:"3.7",height:"2.45"}));
 assert.ok(r); assert.equal(r.capacityKw,4.3*3.7*2.45*40/1000);
});

import {it,expect} from 'vitest';
import {computeMilitaryLedgerPatch,computeWorkforceBreakdown} from '../../supabase/functions/_shared/manpower';
import {microEntryCost} from '../../supabase/functions/_shared/microMovement';
import {allocateNeutralInvestmentSlots} from '../../supabase/functions/_shared/neutralInvestmentPriority';

it('keeps the army food requirement independent of stack count',()=>{
  const cities=[{population_total:800,population_peasants:800}];
  const small=computeMilitaryLedgerPatch(cities,[{soldiers:81,is_active:true}],computeWorkforceBreakdown(cities,0.1,0,0,81));
  expect(small.military_food_upkeep).toBeCloseTo(0.324,8);
  for(const count of [1,5,10]){
    const stacks=Array.from({length:count},()=>({soldiers:500/count,is_active:true}));
    const w=computeWorkforceBreakdown(cities,0.1,0,0,500);
    expect(computeMilitaryLedgerPatch(cities,stacks,w).military_food_upkeep).toBe(2);
  }
});
it('keeps bridges on land and ignores obsolete road cells at sea',()=>{
  expect(microEntryCost({road:true,macroBiome:'sea'})).toBeNull();
  expect(microEntryCost({road:true,macroPassable:false})).toBeNull();
  expect(microEntryCost({road:true,subBiome:'river_channel',macroPassable:true})).toBe(10);
});
it('reserves one expansion only on eligible turns',()=>{
  expect([2,3,6].map(t=>allocateNeutralInvestmentSlots([],[],t,true).expansionLimit)).toEqual([0,1,1]);
});

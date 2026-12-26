'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {parse,median,scan,compare,baseline}=require('./engine.js');
test('median of odd and even sets',()=>{
  assert.equal(median([3,8,2]),3); assert.equal(median([1,5,2,4]),3);
});
test('MAD uses absolute deviations',()=>assert.equal(baseline([1,2,3,4,90],'mad',.1).spread,1.4826));
test('population spread',()=>assert.deepEqual(baseline([2,4],'sd',.1),{center:3,spread:1}));
test('constant histories use spread floor',()=>{
  const r=compare([4,4,4,4,4,4,40],5,3,2);
  assert.deepEqual(r.both,[6]);assert.equal(r.mad.points[5].score,0);
});
test('only earlier readings count',()=>{
  const r=scan([1,1,1,1,1,100,20],5,3,1,'sd');
  assert.equal(r.points[5].center,1);
  assert.equal(r.points[6].center,20.8);
});
test('threshold equality is not a flag',()=>assert.deepEqual(scan([0,0,0,0,0,3],5,3,1,'mad').flags,[]));
test('both high and low outliers',()=>assert.deepEqual(scan([2,2,2,2,2,9,-9],5,3,1,'mad').flags,[5,6]));
test('malformed input and short history',()=>{
  assert.throws(()=>parse('12, 2, NaN'));
  assert.throws(()=>compare([1,2],5,3,1));
  assert.throws(()=>compare([1,2,3,4,5,6],5,3,0));
});

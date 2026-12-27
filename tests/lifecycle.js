import {fixture, assert, equal, GLib, delay} from './desklet-fixture.js';
let passed=0;
async function test(name,fn){const f=fixture({fastTimers:true});try{await fn(f);passed++;print('PASS '+name);}finally{f.cleanup();}}
await test('detached sources are detected and cancellation clears stale ids',async({d})=>{
    d._startDayTimer();const id=d._dayTimer;assert(d._sourceAlive(id));
    GLib.source_remove(id);assert(!d._timerAlive('_dayTimer'));
    d._startDayTimer();assert(d._dayTimer!==id&&d._timerAlive('_dayTimer'));
    GLib.source_remove(d._dayTimer);d._stopDayTimer();equal(d._dayTimer,0);
});
await test('watchdog restores detached input, day and event sources on the GLib loop',async({d})=>{
    let inputs=0;d._syncInputRegion=()=>inputs++;d._clearStuckFlashspot=()=>{};
    d._feed={};d._requestRemoteRefresh=()=>{};d._startInputTimer();d._startDayTimer();d._startEventTimer();
    const names=['_inputTimer','_dayTimer','_eventTimer'];const old=names.map(k=>d[k]);
    old.forEach(id=>GLib.source_remove(id));
    await delay(30);
    names.forEach((k,i)=>assert(d[k]!==old[i]&&d._timerAlive(k),'watchdog failed: '+k));
    assert(inputs>0,'replacement input source never dispatched');
    const watchdog=d._inputWatchdog;d._startTimerWatchdog();equal(d._inputWatchdog,watchdog,'duplicate watchdog');
    d._stopInputTimer();assert(!d._sourceAlive(watchdog));
});
await test('addition starts input; removal cancels sources and releases owned resources',async({d,tracked,main,removed})=>{
    d.startOnToday=false;d._clearStuckFlashspot=()=>{};d._syncInputRegion=()=>{};
    d.on_desklet_added_to_desktop();d._startDayTimer();
    let closed=0,unbound=[],disconnected=0;d._feed={destroy(){closed++;}};d._startEventTimer();
    d._eventChangeTimer=GLib.timeout_add(GLib.PRIORITY_DEFAULT,1000,()=>GLib.SOURCE_REMOVE);
    const ids=[d._dayTimer,d._eventTimer,d._eventChangeTimer,d._inputTimer,d._inputWatchdog];
    const settings={uuid:'x',instanceId:1,bindings:{a:1,b:2},unbindAll:k=>unbound.push(k),disconnectAll:()=>disconnected++};
    d.settings=settings;main.settingsManager.uuids.x={1:settings};tracked.add(d.actor);
    const day=d._dayTip,title=d._titleTip;d.on_desklet_removed();
    assert(ids.every(id=>!d._sourceAlive(id)),'source leaked');equal(closed,1);equal(unbound,['a','b']);equal(disconnected,1);
    equal(removed,[['x',1]]);assert(day.destroyed&&title.destroyed&&!tracked.size&&!d.actor.reactive&&d._destroyed);
    d._trackMouse();assert(!tracked.size,'late callback reclaimed input');
});
await test('old instance teardown preserves replacement settings registration',async({d,main,removed})=>{
    let disconnected=0;d.settings={uuid:'x',instanceId:1,bindings:{},disconnectAll:()=>disconnected++};
    main.settingsManager.uuids.x={1:{replacement:true}};d.on_desklet_removed();equal(removed,[]);equal(disconnected,1);
});
await test('missing settings registry still releases local bindings',async({d,main,removed})=>{
    let unbound=0,disconnected=0;
    d.settings={uuid:'missing',instanceId:1,bindings:{a:1},unbindAll:()=>unbound++,disconnectAll:()=>disconnected++};
    main.settingsManager.unregister=()=>{throw new Error('missing UUID registry');};
    d.on_desklet_removed();equal([unbound,disconnected],[1,1]);equal(removed,[]);
});
await test('input timer restores a detached watchdog',async({d})=>{
    d._syncInputRegion=()=>{};d._clearStuckFlashspot=()=>{};d._startInputTimer();
    const old=d._inputWatchdog;GLib.source_remove(old);await delay(30);
    assert(d._inputWatchdog!==old&&d._timerAlive('_inputWatchdog'),'watchdog was not restored');
});
await test('system settings changes refresh only automatic choices and disconnect on removal',async({d})=>{
    const callbacks=new Map();let next=0,renders=0,reads=0,disconnects=0;
    d._interfaceSettings={connect:(name,cb)=>{callbacks.set(name,cb);return ++next;},disconnect:()=>disconnects++};
    d._render=()=>renders++;d._refreshEventsSoon=()=>reads++;
    d.weekStartSetting='auto';d.eventTimeFormat='auto';d._watchSystemSettings();d._watchSystemSettings();equal(next,2);
    callbacks.get('changed::first-day-of-week')();callbacks.get('changed::clock-use-24h')();equal([renders,reads],[2,1]);
    d.weekStartSetting='monday';d.eventTimeFormat='24';
    callbacks.get('changed::first-day-of-week')();callbacks.get('changed::clock-use-24h')();equal([renders,reads],[2,1]);
    d.on_desklet_removed();equal(disconnects,2);
    d.weekStartSetting='auto';d.eventTimeFormat='auto';
    callbacks.get('changed::first-day-of-week')();callbacks.get('changed::clock-use-24h')();equal([renders,reads],[2,1]);
});
await test('a system text-size change redraws once per burst and stops on removal',async({d,stub})=>{
    let callback=null,renders=0,disconnected=[];
    stub.gi.Clutter.Settings.get_default=()=>({font_dpi:96*1024,disconnect:id=>disconnected.push(id),
        connect:(name,cb)=>{equal(name,'notify::font-dpi');callback=cb;return 77;}});
    d._interfaceSettings={connect:()=>1,disconnect(){}};d._render=()=>renders++;
    d._watchSystemSettings();assert(callback,'text size is not watched');
    for(let i=0;i<20;i++)callback();
    equal(renders,0,'redrawn before the toolkit has the new size');await delay(30);equal(renders,1);
    callback();d.on_desklet_removed();equal(disconnected,[77]);await delay(30);equal(renders,1,'redrawn after removal');
    callback();await delay(30);equal(renders,1,'late notification redrew a removed desklet');
});
await test('turning events off cancels queries, timers and cached events',async({d})=>{
    let closed=0;d._feed={destroy(){closed++;}};d._startEventTimer();const id=d._eventTimer;
    d._eventIndex={old:[1]};d.showEvents=false;d._openOrCloseFeed();
    assert(!d._sourceAlive(id));equal(d._eventIndex,{});equal(closed,1);equal(d._feed,null);equal(d._fetchToken,1);
    let opened=0;d._source={};d.showEvents=true;d._openFeed=()=>opened++;d._openOrCloseFeed();equal(opened,1);
});
await test('failed settings initialization shows fallback and starts no timers',async({d,stub,ids,logs})=>{
    stub.ui.settings.DeskletSettings=class{constructor(){this.isReady=false;}bind(){throw new Error('bound unready settings');}};
    d._ready=false;await d._bootstrap();
    equal(d.content.text,'Big Calendar could not start.');assert(!d._ready&&ids.size===0&&logs.length>=1);
    d.startOnToday=false;d._restoreView();d._rememberView(); // Safe after failed initialization.
});
await test('UI startup failure is caught and displayed',async({d,logs})=>{
    d._ready=false;d._bindSettings=()=>{d.settings={isReady:true};};d._restoreView=()=>{};
    d._buildUi=()=>{throw new Error('UI failure');};await d._bootstrap();
    equal(d.content.text,'Big Calendar could not start.');assert(!d._ready&&logs.some(e=>e.message==='UI failure'));
    assert(!d._timerAlive('_dayTimer')&&!d._timerAlive('_eventTimer'));
});
print('Lifecycle tests passed: '+passed);

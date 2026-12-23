  function mount(canvas, options = {}) {
    mounted.get(canvas)?.destroy();
    const controls = [canvas], listeners = [];
    const oldAttrs = ["tabindex", "role", "aria-label", "aria-valuenow", "aria-valuetext", "aria-valuemin", "aria-valuemax", "aria-orientation"].map((attr) => [attr, canvas.getAttribute(attr)]);
    const oldTouch = canvas.style.touchAction;
    canvas.style.touchAction = "none";
    if (multi) {
      const high = document.createElement("span");
      high.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
      canvas.after(high);
      controls.push(high);
    }
    const secondary = number === 2 || number === 5 || number === 8 || number === 10;
    const staticMotion = options.reducedMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current = normalized(options.value), state = idle(copy(current)), active = options.active !== false;
    let pointer = null, moving = false, lastX = 0, lastTick = -10, lastWhen = 0, frame = 0, remove = false;
    let impulse = 0, velocity = 0, tiltSpeed = 0, speed = 0, now = 0, elapsed = 0, origin = 0;
    // 连续滑轨直接跟手，按下远处目标时才用弹簧接近。松手保留当前速度。
    const discrete=number===5||number===8;
    let aim=copy(current), settling=false, contact=null, deferredRelease=false, prevPoint=null, lastTurn=-1e5, lastSign=0;
    const sample=()=>multi?state.value[state.handle]:state.value;
    function arrive(){
      if(!contact)return;
      state.slot=Math.round(current*stops);hit(contact.dir);
      notify('contact',1);
      contact=null;
    }
    const listen = (el, name, fn) => {
      el.addEventListener(name, fn);
      listeners.push(() => el.removeEventListener(name, fn));
    };
    const notify = (type, power = 1, extra = 0) => options.onSound?.(type, copy(current), power, state.handle, extra);
    function accessible() {
      controls.forEach((el, j) => {
        const low = multi ? j ? Math.round(100 + 800 * (current[0] + gap)) : 100 : number === 6 ? 16 : 0;
        const high = multi ? j ? 900 : Math.round(100 + 800 * (current[1] - gap)) : number === 6 ? 28 : stops;
        const pos = multi ? Math.round(100 + 800 * current[j]) : Math.round(current * stops) + (number === 6 ? 16 : 0);
        el.setAttribute("aria-valuemin", low);
        el.setAttribute("aria-valuemax", high);
        el.setAttribute("aria-valuenow", pos);
        el.setAttribute("aria-valuetext", multi ? pos + " 元" : caption(current));
      });
    }
    function draw2() {
      if (!active || remove) return;
      renderFrame(canvas, manualPhase, state, options);
    }
    function request() {
      if (!remove && active && !frame && !document.hidden) frame = requestAnimationFrame(advance);
    }
    function hit(dir = 1) {
      state.age = 0;
      impulse = dir < 0 ? -1 : 1;
      state.hit = 1;
    }
    function advance(t) {
      frame = 0;
      if (!active || remove || document.hidden) return;
      const dt = now ? clamp((t - now) / 1e3, 1e-3, 0.052) : 1 / 60;
      now = t;
      elapsed += dt;
      state.time = staticMotion ? 0 : elapsed;
      state.age += dt;
      state.hit = staticMotion ? 0 : Math.exp(-12 * state.age);
      state.spring = staticMotion ? 0 : impulse * Ht(state.age, 36, 9);
      speed *= Math.exp(-dt * 10);
      state.velocity = staticMotion ? 0 : speed;
      let unsettled = false;
      if(!secondary && settling){
        const steps=Math.ceil(dt*240), h=dt/steps;
        let pos=sample();
        const goal=multi?aim[state.handle]:aim;
        for(let j=0;j<steps;j++){
          velocity+=((goal-pos)*1470-72*velocity)*h;
          pos+=velocity*h;
        }
        if(Math.abs(goal-pos)<.00038&&Math.abs(velocity)<.019||staticMotion){pos=goal;velocity=0;settling=false}
        else unsettled=true;
        if(multi)state.value[state.handle]=pos;else state.value=pos;
        state.velocity=clamp(velocity,-4,4);
        if(deferredRelease&&(!settling||Math.abs(goal-pos)<.016)){
          hit(speed);notify('release',.45);deferredRelease=false;
        }
      }
      if (secondary && !(number === 2 && state.down)) {
        const gravity = number === 10;
        const steps = Math.ceil(dt * 240), h = dt / steps;
        for (let i = 0; i < steps; i++) {
          const distance = current - state.value;
          const stiffness = gravity ? 60 : number === 2 ? 570 : number === 5 ? 1060 : 1240;
          const damping = gravity ? 10.6 : number === 2 ? 16.3 : number === 5 ? 38 : 39;
          velocity += (distance * stiffness - velocity * damping) * h;
          const old=state.value;
          state.value += velocity * h;
          if(contact&&((current-old)*(current-state.value)<=0||Math.abs(state.value-current)<.0045))arrive();
          if (gravity) {
            const tiltTarget = clamp(distance * 0.59 + velocity * 0.034, -0.236, 0.236);
            tiltSpeed += ((tiltTarget - state.tilt) * 265 - tiltSpeed * 23) * h;
            state.tilt += tiltSpeed * h;
            if (state.value >= 1 && velocity > 0 || state.value <= 0 && velocity < 0) {
              const wall = state.value >= 1 ? 1 : 0;
              state.value = wall;
              if (Math.abs(velocity) > 0.092) {
                hit(wall ? 1 : -1);
                state.full = wall === 1 && current === 1;
                state.left = wall === 0 && current === 0;
                options.onSound?.("impact",wall,Math.min(1, Math.abs(velocity) * 0.68),state.handle);
              }
              velocity = Math.abs(velocity) < 0.09 ? 0 : -velocity * 0.37;
            }
          }
        }
        if (staticMotion || Math.abs(current - state.value) < 25e-5 && Math.abs(velocity) < 6e-3) {
          state.value = current;
          velocity = 0;
          if (gravity) state.full = current === 1;
          if(contact)arrive();
        } else unsettled = true;
        if (gravity && (Math.abs(state.tilt) > 3e-4 || Math.abs(tiltSpeed) > 3e-3) && !staticMotion) unsettled = true;
        else if (gravity) state.tilt = tiltSpeed = 0;
      }
      const point=sample();
      if(prevPoint!==null && !staticMotion){
        const rate=clamp((point-prevPoint)/dt,-6.5,6.5);
        // 普通滑钮抬手后保留余速，不再重新触发滑动声。重力球和磁吸控件仍在运动。
        if(Math.abs(rate)>.046&&(state.down||deferredRelease||discrete||number===10)){
          options.onSound?.('drag',copy(state.value),rate,state.handle);
          if(number===6&&Math.abs(rate)>.13){
            const dir=Math.sign(rate);
            if(dir!==lastSign&&lastSign&&t-lastTurn>83){hit(dir);notify('turn');lastTurn=t}
            lastSign=dir;
          }
        }
      }
      prevPoint=point;
      draw2();
      if (unsettled || !staticMotion && (state.age < 0.8 || Math.abs(speed) > 0.01 || number === 1 || number === 9)) request();
      else now = 0;
    }
    function setValue(value, emit = false) {
      const next = normalized(value);
      const before = multi ? current[state.handle] : current, after = multi ? next[state.handle] : next;
      const changed = multi ? next.some((v, i) => v !== current[i]) : next !== current;
      if (!changed) return;
      current = next;
      if(discrete&&emit){
        contact={dir:Math.sign(after-before)};
        if(staticMotion)arrive();
      }else state.slot=Math.round(after*stops);
      if (!secondary || staticMotion || number === 2 && state.down) {
        aim=copy(current);
        const jump=emit&&!secondary&&!staticMotion&&!moving&&Math.abs(after-before)>.093;
        if(jump)settling=true;
        else if(!(settling&&emit&&state.down&&!moving)){
          state.value=copy(current);settling=false;velocity=0;
        }
      }
      if (number === 10) {
        state.full = current === 1 && (staticMotion || state.value === 1);
        state.left = false;
      }
      if (emit) {
        const precise = number === 5 || number === 6 || number === 8;
        if (!discrete&&number!==10&&(precise||!state.down||after===0||after===1))hit(after-before);
        if(number===10&&staticMotion&&(after===0||after===1))notify("impact",.7);
        const cell = number === 3 ? 40 : number === 9 ? 16 : number === 7 ? 4 : 10;
        if (precise || !state.down || Math.round(after * cell) !== Math.round(before * cell)) {
          const stamp = performance.now();
          if (stamp - lastTick > 33 || after === 1 || after === 0 || number===7&&(after>=.5)!==(before>=.5)) {
            notify("step", precise || !state.down ? 0.93 : 0.48, (after>=.5)!==(before>=.5)?1:0);
            lastTick = stamp;
          }
        }
      }
      accessible();
      request();
      if (emit) options.onInput?.(copy(current));
    }
    function activate() {
      if (remove) return;
      if (!active) {
        active = true;
        now = 0;
        state = idle(copy(current));
        aim=copy(current);prevPoint=null;contact=null;settling=deferredRelease=false;lastSign=0;
        velocity = tiltSpeed = speed = impulse = 0;
        options.onActivate?.();
        accessible();
        draw2();
        request();
      }
    }
    function reset(value = initial) {
      current = normalized(value);
      state = idle(copy(current));
      aim=copy(current);prevPoint=null;contact=null;settling=deferredRelease=false;lastSign=0;
      velocity = tiltSpeed = speed = impulse = now = 0;
      accessible();
      draw2();
      request();
    }
    function coordinate(e) {
      const box = canvas.getBoundingClientRect();
      const scale = Math.min(canvas.width / W, canvas.height / H) * box.width / canvas.width;
      return 0.5 + (e.clientX - box.left - box.width * 0.5) / (scale * zoom * spec.span);
    }
    function changeAt(raw) {
      if (multi) {
        const v = copy(current);
        if (state.handle === 0) v[0] = clamp(raw, 0, v[1] - gap);
        else v[1] = clamp(raw, v[0] + gap, 1);
        setValue(v, true);
      } else setValue(raw, true);
    }
    function move(e) {
      if (e.pointerId !== pointer) return;
      const raw = coordinate(e), ts = e.timeStamp, diff = raw - lastX;
      if (Math.abs(diff) > 1e-5) {
        const v = clamp(diff * 1e3 / Math.max(6, ts - lastWhen), -4.1, 4.1);
        if (v * speed < -0.65 && number === 6) hit(v);
        speed = 0.52 * speed + 0.48 * v;
        if (Math.abs(raw - origin) > 5e-3) moving = true;
      }
      lastX = raw;
      lastWhen = ts;
      changeAt(raw);
      // 温度和金额的显示数值有档距，指下的滑钮仍按浮点位置移动。
      if(moving&&!secondary&&!staticMotion){
        if(multi){
          const k=state.handle,lo=k?current[0]+gap:0,hi=k?1:current[1]-gap;
          state.value[k]=clamp(raw,lo,hi);
        }else state.value=clamp(raw);
        velocity=0;settling=false;aim=copy(current);
      }
      if (number === 2) {
        const out = raw - clamp(raw);
        state.value = out ? clamp(raw) + Math.sign(out) * 0.279 * (1 - Math.exp(-Math.abs(out) * 5.8)) : current;
      }
      // 高频指针事件合并到同一重绘帧。
      request();
    }
    function release(e) {
      if (e.pointerId !== pointer) return;
      if (e.type === "pointerup" && Math.abs(coordinate(e) - lastX) > 1e-5) move(e);
      const id = pointer;
      pointer = null;
      state.down = false;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      if (!active || remove) return;
      if(!secondary&&moving&&!staticMotion){
        aim=copy(current);settling=true;velocity=clamp(speed*.21,-.34,.34);
      }
      if (number === 2 && state.value !== current) {
        velocity = 0;
        hit(state.value < 0 ? 1 : -1);
        notify("spring",clamp(Math.abs(state.value-current)*4,.25,1));
      } else if (!moving && settling && !secondary) {
        deferredRelease=true;
      } else if (number !== 10 && number !== 5 && number !== 8) {
        hit(speed);
        notify("release", moving ? 0.62 : 0.45);
      }
      moving = false;
      request();
      if (e.type !== "pointercancel") options.onChange?.(copy(current));
    }
    listen(canvas, "pointerdown", (e) => {
      if (e.button !== 0 || pointer !== null || !e.isPrimary) return;
      e.preventDefault();
      activate();
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      origin = lastX = coordinate(e);
      lastWhen = e.timeStamp;
      state.handle = multi && Math.abs(current[1] - origin) < Math.abs(current[0] - origin) ? 1 : 0;
      if(multi)state.value[1-state.handle]=current[1-state.handle];
      prevPoint=sample();lastSign=0;deferredRelease=false;
      controls[state.handle].focus({ preventScroll: true });
      state.focus = false;
      state.down = true;
      moving = false;
      speed = 0;
      if (number === 2) velocity = 0;
      notify("press", 0.44);
      move(e);
    });
    listen(canvas, "pointermove", move);
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) listen(canvas, event, release);
    controls.forEach((el, j) => {
      el.tabIndex = 0;
      el.setAttribute("role", "slider");
      el.setAttribute("aria-orientation", "horizontal");
      el.setAttribute("aria-label", spec.name + (multi ? j ? "上限" : "下限" : ""));
      listen(el, "focus", () => {
        if (!active && el.matches(":focus-visible")) activate();
        state.handle = j;
        state.focus = true;
        draw2();
      });
      listen(el, "blur", () => {
        state.focus = false;
        draw2();
      });
      listen(el, "keydown", (e) => {
        const step = oneStep * (e.shiftKey ? Math.min(10, Math.max(1, Math.round(stops / 10))) : 1);
        const jump = Math.max(oneStep, Math.round(stops * 0.1) * oneStep);
        const dx = { ArrowLeft: -step, ArrowRight: step, ArrowDown: -step, ArrowUp: step, PageDown: -jump, PageUp: jump };
        if (!Object.prototype.hasOwnProperty.call(dx, e.key) && !["Home", "End"].includes(e.key)) return;
        e.preventDefault();
        activate();
        state.handle = j;prevPoint=sample();deferredRelease=false;
        state.focus = true;
        const x = multi ? current[j] : current;
        changeAt(e.key === "Home" ? 0 : e.key === "End" ? 1 : x + dx[e.key]);
        draw2();
        options.onChange?.(copy(current));
      });
    });
    listen(document, "visibilitychange", () => {
      now = 0;
      if (!document.hidden) request();
    });
    const api = {
      get value() {
        return copy(current);
      },
      get active() {
        return active;
      },
      set value(v) {
        activate();
        setValue(v);
      },
      get description() {
        return caption(current);
      },
      reset,
      activate,
      draw: draw2,
      pause() {
        if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
        pointer = null;
        state.down = false;
        active = false;
        cancelAnimationFrame(frame);
        frame = now = 0;
      },
      destroy() {
        remove = true;
        api.pause();
        listeners.forEach((off) => off());
        if (multi) controls[1].remove();
        for (const [attr, v] of oldAttrs) {
          if (v === null) canvas.removeAttribute(attr);
          else canvas.setAttribute(attr, v);
        }
        canvas.style.touchAction = oldTouch;
        mounted.delete(canvas);
      }
    };
    mounted.set(canvas, api);
    accessible();
    draw2();
    request();
    return api;
  }
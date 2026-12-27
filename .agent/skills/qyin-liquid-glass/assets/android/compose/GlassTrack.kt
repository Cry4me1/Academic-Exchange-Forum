/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass.compose

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.progressSemantics
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.key.*
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.*
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.*
import com.qyin.liquidglass.*
import kotlin.math.*

private class Drag {
    var start = 0f
    var pad = 0f
    var span = 1f
    var last = 0f
    fun value(x: Float, dx: Float, rtl: Boolean, toggle: Boolean): Float {
        val t = if (toggle) start+(if (rtl) -dx else dx)/span
            else if (rtl) 1-(x-pad)/span else (x-pad)/span
        return t.coerceIn(0f,1f)
    }
}

@Composable
private fun Rail(
    toggle: Boolean, fraction: Float, modifier: Modifier, enabled: Boolean, style: GlassStyle,
    backdrop: GlassLens.Backdrop?, preview: (Float) -> Float, finish: (Float, Boolean) -> Unit
) {
    val state = rememberGlass(if (toggle) GlassMotion.SWITCH else GlassMotion.SLIDER, style,backdrop)
    val motion = state.motion
    val rail = remember(state) { GlassRail(state.lens) }
    val hold = remember(state) { Drag() }
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    remember(state) { motion.position.reset(fraction.toDouble()) }
    SideEffect {
        if (!motion.held() && motion.position.t != fraction.toDouble()) {
            motion.position.t = fraction.toDouble()
            state.wake()
        }
    }
    Box(modifier.then(if(backdrop==null&&state.outer?.source!=null)state.anchor else Modifier).defaultMinSize(if (toggle) 58.dp else 144.dp,48.dp)
        .glassFocus(style,enabled)
        .drawBehind {
            state.frame
            rail.draw(drawContext.canvas.nativeCanvas,size.width,size.height,density,rtl,motion,style,state.background(backdrop))
        }
        .glassDrag(state,enabled,rtl, begin = { x,w,h,d ->
            hold.pad=GlassRail.margin(w,h,d,toggle)
            hold.span=max(1f,w-hold.pad*2)
            hold.start=fraction
            hold.last=fraction
            motion.begin(style.reduced())
            if (!toggle) {
                hold.last=preview(hold.value(x,0f,rtl,false))
                motion.position.t=hold.last.toDouble()
            }
            true
        }, move = { x,dx ->
            hold.last=preview(hold.value(x,dx,rtl,toggle))
            motion.position.t=hold.last.toDouble()
        }, finish = { x,dx,moved,valid ->
            val target = if (toggle && !moved) 1f-hold.start else hold.value(x,dx,rtl,toggle)
            motion.end(false,!valid,style)
            motion.position.t=fraction.toDouble()
            finish(target,valid)
        })
    )
}

/** A controlled slider. steps is the number of interior stops, as in Compose Slider. */
@Composable
fun GlassSlider(
    value: Float, onValueChange: (Float) -> Unit, modifier: Modifier = Modifier,
    valueRange: ClosedFloatingPointRange<Float> = 0f..1f, steps: Int = 0,
    enabled: Boolean = true, deferred: Boolean = false, style: GlassStyle = remember { GlassStyle() },
    backdrop: GlassLens.Backdrop? = null, onPreview: ((Float) -> Unit)? = null,
    onCommit: ((Float) -> Unit)? = null, onCancel: (() -> Unit)? = null
) {
    val min = valueRange.start
    val max = valueRange.endInclusive
    val span = max-min
    require(value.isFinite() && span.isFinite() && span > 0 && steps >= 0 && steps < Int.MAX_VALUE)
    val bounded = value.coerceIn(min,max)
    val increment = span / if (steps>0) (steps+1) else 20
    fun snap(v: Float): Float {
        val f = v.coerceIn(min,max)
        return if (steps==0) f else (min+round((f-min)/increment)*increment).coerceIn(min,max)
    }
    val requested=remember { Drag() }
    SideEffect { requested.last=bounded }
    fun change(v: Float) {
        if (v != requested.last) { requested.last=v; onValueChange(v) }
    }
    fun commit(v: Float): Boolean {
        if (!enabled || !v.isFinite()) return false
        val fixed=snap(v)
        change(fixed)
        onCommit?.invoke(fixed)
        return true
    }
    val direction = if (LocalLayoutDirection.current==LayoutDirection.Rtl) -1 else 1
    val input = modifier.semantics {
            if (!enabled) disabled() else setProgress { commit(it) }
        }.progressSemantics(bounded,valueRange,steps)
        .onKeyEvent {
            if (it.type!=KeyEventType.KeyDown) false
            else when (it.key) {
                Key.DirectionLeft -> commit(bounded-increment*direction)
                Key.DirectionRight -> commit(bounded+increment*direction)
                Key.MoveHome -> commit(min)
                Key.MoveEnd -> commit(max)
                else -> false
            }
        }
    Rail(false,(bounded-min)/span,input,enabled,style,backdrop,preview={ f ->
        val next=snap(min+f*span)
        onPreview?.invoke(next)
        if (!deferred) change(next)
        (next-min)/span
    },finish={ f,valid ->
        if (valid) commit(min+f*span) else onCancel?.invoke()
        requested.last=bounded
    })
}

/** Host owns checked. If a request is rejected or deferred the knob follows the confirmed value. */
@Composable
fun GlassSwitch(
    checked: Boolean, onCheckedChange: (Boolean) -> Unit, modifier: Modifier = Modifier,
    enabled: Boolean = true, style: GlassStyle = remember { GlassStyle() },
    backdrop: GlassLens.Backdrop? = null
) {
    fun toggle(): Boolean {
        if (enabled) onCheckedChange(!checked)
        return enabled
    }
    val input = modifier.semantics(mergeDescendants=true) {
            role=Role.Switch
            toggleableState=ToggleableState(checked)
            if (!enabled) disabled() else onClick { toggle() }
        }.onKeyEvent {
            it.type==KeyEventType.KeyUp &&
                (it.key==Key.Spacebar || it.key==Key.Enter || it.key==Key.DirectionCenter) && toggle()
        }
    Rail(true,if (checked) 1f else 0f,input,enabled,style,backdrop,preview={ it },finish={ f,valid ->
        val next=f>=.5f
        if (valid && next!=checked) onCheckedChange(next)
    })
}

/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass.compose

import androidx.compose.runtime.*
import com.qyin.liquidglass.*
import kotlinx.coroutines.channels.Channel

import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot

internal class GlassParent(val style:GlassStyle,val source:GlassLens.Backdrop?,val anchor:GlassState)
internal val LocalGlassParent = compositionLocalOf<GlassParent?> { null }

/** Only the draw pass observes frames. Recomposition keeps velocity and active pointer state. */
internal class GlassState(kind: Int, val current: State<GlassStyle>) {
    var host:android.view.View?=null
    val motion = GlassMotion(kind)
    val lens = GlassLens()
    val requests = Channel<Unit>(Channel.CONFLATED)
    var frame by mutableIntStateOf(0)
    val style get() = current.value
    var origin by mutableStateOf(Offset.Zero)
    var outer by mutableStateOf<GlassParent?>(null)
    val anchor=Modifier.onGloballyPositioned { origin=it.positionInRoot() }
    private val inherited=GlassLens.Backdrop { canvas ->
        val parent=outer
        if(parent!=null) {
            val delta=parent.anchor.origin-origin
            canvas.translate(delta.x,delta.y)
            parent.source?.draw(canvas)
        }
    }
    private var live: GlassLens.LiveBackdrop?=null
    private val repaint=Runnable { frame++ }
    fun follow(next: GlassLens.LiveBackdrop?){
        if(live===next)return
        live?.forget(repaint)
        live=next
        next?.observe(repaint)
    }
    fun background(local:GlassLens.Backdrop?):GlassLens.Backdrop?{
        // Position, background and parent scroll can trigger a draw without an active spring.
        val now=host?.drawingTime?:0L
        if(now>0L)lens.frameTime(now*1_000_000L)
        lens.parent(outer?.style)
        if(((local ?: outer?.source) as? GlassLens.LiveBackdrop)?.available()==false)return null
        return local ?: if(outer?.source!=null)inherited else null
    }
    fun wake() { requests.trySend(Unit) }
    fun cancel() {
        if (motion.held()) {
            motion.end(false, true, style)
            wake()
        }
    }
    suspend fun run() {
        for (ignored in requests) {
            do {
                val more = withFrameNanos { lens.frameTime(it); motion.frame(it, style) }
                frame++
            } while (more)
        }
    }
}
@Composable
internal fun rememberGlass(kind: Int, style: GlassStyle, backdrop: GlassLens.Backdrop?): GlassState {
    val current = rememberUpdatedState(style)
    val state = remember(kind) { GlassState(kind, current) }
    val outer=LocalGlassParent.current
    val view=androidx.compose.ui.platform.LocalView.current
    val display=view.display
    SideEffect {
        state.host=view
        state.outer=outer
        state.follow((backdrop ?: outer?.source) as? GlassLens.LiveBackdrop)
        if(display!=null)state.lens.refreshRate(display.refreshRate)
    }
    LaunchedEffect(state) { state.run() }
    DisposableEffect(state) {
        onDispose { state.follow(null);state.host=null;state.lens.release(); state.requests.close() }
    }
    return state
}

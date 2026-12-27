/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass.compose

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.*
import com.qyin.liquidglass.*

/** Decorative container. Keep the original clickable, selection or scroll handler on the host. */
@Composable
fun GlassSurface(
    modifier: Modifier = Modifier,
    style: GlassStyle = remember { GlassStyle() },
    backdrop: GlassLens.Backdrop? = null,
    interactive: Boolean = false,
    path: android.graphics.Path? = null,
    content: @Composable BoxScope.() -> Unit
) {
    val state=rememberGlass(GlassMotion.SURFACE,style,backdrop)
    val motion=state.motion
    val inherited=LocalGlassParent.current
    val source=remember(inherited,backdrop,state,style){
        if(backdrop!=null || inherited==null)GlassParent(style,backdrop,state)
        else GlassParent(style,inherited.source,inherited.anchor)
    }
    var spot by remember { mutableStateOf<Offset?>(null) }
    var focused by remember { mutableStateOf(false) }
    Box(modifier.then(state.anchor)
        .onFocusChanged { focused=it.hasFocus }
        .drawBehind {
            state.frame
            if(size.width<=0f || size.height<=0f)return@drawBehind
            val a=if(focused && style.appearance==GlassStyle.Appearance.INTERACTION)1f else motion.pressure
            val at=spot?:center
            val sx=1+(motion.sx-1)*.24f*minOf(1f,160*density/size.width)
            val sy=1+(motion.sy-1)*.24f*minOf(1f,160*density/size.height)
            state.lens.clip(path)
            val c=drawContext.canvas.nativeCanvas
            state.lens.draw(c,center.x+motion.dx*9*density,center.y+motion.dy*9*density,
                size.width,size.height,sx,sy,a,(2*at.x/size.width-1)*a,(2*at.y/size.height-1)*a,
                motion.pulse*.24f,GlassLens.PANEL,style,density,state.background(backdrop))
            if(!interactive&&spot!=null&&(a>0||style.appearance==GlassStyle.Appearance.PERSISTENT))
                state.lens.glint(c,at.x,at.y,density,1f)
        }
        .then(if(style.contentGain(false)==0f) Modifier else Modifier.drawWithContent {
            state.frame
            val canvas=drawContext.canvas.nativeCanvas
            val distance=if(focused)0f else style.contentGain(false)*9*density
            val save=canvas.save()
            try{canvas.translate(motion.dx*distance,motion.dy*distance); drawContent()}
            finally{canvas.restoreToCount(save)}
        })
        .pointerInput(interactive) {
            try {
                awaitPointerEventScope {
                    var start=Offset.Zero
                    var drag=false
                    while(true){
                        val event=awaitPointerEvent(PointerEventPass.Main)
                        val c=event.changes.singleOrNull()
                        if(c==null||c.isConsumed||event.type==PointerEventType.Exit){
                            spot=null;state.cancel();continue
                        }
                        if(!c.pressed){
                            if(motion.held()){
                                motion.end(!drag,false,state.style);state.wake()
                            }
                            spot=if(c.type==PointerType.Mouse)c.position else null
                            continue
                        }
                        spot=c.position
                        if(!interactive)continue
                        if(!c.previousPressed){
                            start=c.position;drag=false;motion.begin(state.style.reduced());state.wake()
                        }else if(motion.held()){
                            val delta=c.position-start
                            drag=drag||delta.getDistance()>viewConfiguration.touchSlop
                            val span=minOf(size.width,size.height).coerceAtLeast(1).toDouble()
                            motion.drag(delta.x/span,delta.y/span,state.style);state.wake()
                        }
                        if(awaitPointerEvent(PointerEventPass.Final).changes.any { it.isConsumed } && drag){
                            spot=null;state.cancel()
                        }
                    }
                }
            } finally { spot=null;state.cancel() }
        }
    ) {
        val scope=this
        CompositionLocalProvider(LocalGlassParent provides source){scope.content()}
    }
}

/** Keep this state at a stable composition position. A seek supersedes an active spring. */
@Stable
class GlassExpansion internal constructor(private val style: State<GlassStyle>,initial: Float) {
    private val motion=GlassMotion.Expansion().apply { seek(initial) }
    var progress by mutableFloatStateOf(motion.progress())
        private set
    val contentAlpha get()=((progress-.32f)/.68f).coerceIn(0f,1f)
    internal var running by mutableStateOf(false)
        private set
    fun seek(value: Float){
        motion.seek(value);running=false;progress=motion.progress()
    }
    fun expand(open: Boolean){
        motion.expand(open,style.value)
        progress=motion.progress();running=!style.value.reduced()
    }
    fun release(speed: Float): Boolean {
        val open=motion.release(speed,style.value)
        progress=motion.progress();running=!style.value.reduced()
        return open
    }
    internal fun frame(seconds: Float){
        if(!running)return
        running=motion.advance(seconds,style.value)
        progress=motion.progress()
    }
}

@Composable
fun rememberGlassExpansion(style: GlassStyle,initial: Float=0f): GlassExpansion {
    val current=rememberUpdatedState(style)
    val state=remember { GlassExpansion(current,initial) }
    if(state.running) LaunchedEffect(state){
        var previous=withFrameNanos { it }
        while(state.running){
            withFrameNanos {
                state.frame((it-previous)*1e-9f)
                previous=it
            }
        }
    }
    return state
}

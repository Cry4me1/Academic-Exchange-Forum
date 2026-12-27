/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass.compose

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.*
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.qyin.liquidglass.*

/** Use a content description on the icon or a visible text label. Host retains the real action. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun GlassButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    style: GlassStyle = remember { GlassStyle() },
    backdrop: GlassLens.Backdrop? = null,
    onLongClick: (() -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val state = rememberGlass(GlassMotion.BUTTON, style,backdrop)
    val motion = state.motion
    val source = remember { MutableInteractionSource() }
    val origin = remember { FloatArray(2) }
    Box(modifier.then(if(backdrop==null&&state.outer?.source!=null)state.anchor else Modifier).defaultMinSize(48.dp, 48.dp)
        .drawWithContent {
            state.frame
            val span = minOf(size.width,size.height*1.45f)
            val edge = (1-span/size.width.coerceAtLeast(1f))*motion.pressure
            val x = span * motion.dx
            val y = span * motion.dy
            state.lens.draw(drawContext.canvas.nativeCanvas, center.x+x, center.y+y,
                size.width, size.height, 1+(motion.sx-1)*span/size.width.coerceAtLeast(1f), motion.sy, motion.pressure, motion.dx*4+edge*origin[0],
                motion.dy*4+edge*origin[1], motion.pulse, GlassLens.BUTTON, style, density, state.background(backdrop))
            val gain=style.contentGain(true)
            val mark=if(gain==1f)motion.glyph else 1+(motion.glyph-1)*gain
            withTransform({ translate(x*gain,y*gain); scale(mark,mark,center) }) {
                this@drawWithContent.drawContent()
            }
        }
        .pointerInput(enabled) {
            if (!enabled) return@pointerInput
            try {
                awaitEachGesture {
                    val down = awaitFirstDown(false, PointerEventPass.Initial)
                    origin[0]=2*down.position.x/size.width.coerceAtLeast(1)-1
                    origin[1]=2*down.position.y/size.height.coerceAtLeast(1)-1
                    motion.begin(state.style.reduced()); state.wake()
                    var moved = false
                    while (true) {
                        val event = awaitPointerEvent(PointerEventPass.Initial)
                        val c = event.changes.firstOrNull { it.id == down.id }
                        if (c == null || event.changes.size > 1 || c.isConsumed) {
                            c?.consume(); state.cancel(); break
                        }
                        val delta = c.position-down.position
                        val inside = c.position.x >= 0 && c.position.x < size.width &&
                            c.position.y >= 0 && c.position.y < size.height
                        moved = moved || delta.getDistance() > viewConfiguration.touchSlop
                        if (!c.pressed) {
                            if (moved || !inside) c.consume()
                            motion.end(!moved && inside, moved || !inside, state.style)
                            state.wake(); break
                        }
                        val w = minOf(size.width.toDouble(),size.height*1.45).coerceAtLeast(1.0)
                        motion.drag(delta.x/w, delta.y/w, state.style); state.wake()
                        if (moved && kotlin.math.abs(delta.x) > kotlin.math.abs(delta.y)) c.consume()
                        val last = awaitPointerEvent(PointerEventPass.Final)
                        if (last.changes.any { it.isConsumed } && moved &&
                            kotlin.math.abs(delta.y) >= kotlin.math.abs(delta.x)) { state.cancel(); break }
                    }
                }
            } finally { state.cancel() }
        }
        .glassFocus(style,enabled,false)
        .combinedClickable(interactionSource=source, indication=null, enabled=enabled,
            role=Role.Button, onLongClick=onLongClick, onClick={
                if (!motion.held() && motion.press.t == 0.0) {
                    origin.fill(0f);motion.begin(style.reduced()); motion.end(true,false,style); state.wake()
                }
                onClick()
            }), contentAlignment=Alignment.Center) { content() }
}

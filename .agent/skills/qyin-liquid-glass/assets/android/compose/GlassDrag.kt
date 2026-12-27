/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass.compose

import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.*
import com.qyin.liquidglass.GlassStyle
import kotlin.math.abs

/** Observe in Initial so a tap cannot both commit a drag and click a nested selectable. */
@Composable
internal fun Modifier.glassDrag(
    state: GlassState, enabled: Boolean, geometry: Any?,
    begin: (x: Float, width: Float, height: Float, density: Float) -> Boolean,
    move: (x: Float, dx: Float) -> Unit,
    finish: (x: Float, dx: Float, moved: Boolean, valid: Boolean) -> Unit
): Modifier {
    val start by rememberUpdatedState(begin)
    val drag by rememberUpdatedState(move)
    val stop by rememberUpdatedState(finish)
    return pointerInput(enabled, state, geometry) {
        if (!enabled) return@pointerInput
        awaitEachGesture {
            val down = awaitFirstDown(false, PointerEventPass.Initial)
            if (down.isConsumed || !start(down.position.x,size.width.toFloat(),size.height.toFloat(),density))
                return@awaitEachGesture
            down.consume()
            state.wake()
            var moved = false
            try {
                while (true) {
                    val event = awaitPointerEvent(PointerEventPass.Initial)
                    val c = event.changes.singleOrNull()
                    if (c == null || c.id != down.id || c.isConsumed) break
                    val d = c.position - down.position
                    if (!moved && d.getDistance() > viewConfiguration.touchSlop) {
                        if (abs(d.y) > abs(d.x)) break
                        moved = true
                    }
                    if (moved || !c.pressed) c.consume()
                    if (!c.pressed) {
                        stop(c.position.x, d.x, moved, c.position.y in -72*density..size.height+72*density)
                        break
                    }
                    drag(c.position.x, d.x)
                    state.wake()
                    if (!moved && awaitPointerEvent(PointerEventPass.Final).changes.any { it.isConsumed }) break
                }
            } finally {
                if (state.motion.held()) stop(down.position.x,0f,false,false)
                state.wake()
            }
        }
    }
}

@Composable
internal fun Modifier.glassFocus(style: GlassStyle, enabled: Boolean, ownFocus: Boolean = true): Modifier {
    var focused by remember { mutableStateOf(false) }
    val focus = this.onFocusChanged { focused = it.isFocused }
        .drawWithContent {
            drawContent()
            if (focused) drawRoundRect(Color(style.accent), cornerRadius=CornerRadius(size.minDimension/2),
                style=Stroke(2*density))
        }
    return if (ownFocus) focus.focusable(enabled) else focus
}

/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass.compose

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.*
import com.qyin.liquidglass.*

private class Slots(n: Int) {
    val left=FloatArray(n)
    val width=FloatArray(n)
    val top=FloatArray(n)
    val iconHeight=FloatArray(n)
    val art=FloatArray(n)
    val words=FloatArray(n)
}

/** The host supplies label content and independent actions. Slot numbers include actions. */
@Composable
fun GlassTabs(
    count: Int, selected: Int, onSelect: (Int) -> Unit, modifier: Modifier = Modifier,
    actions: Set<Int> = emptySet(), enabled: (Int) -> Boolean = { true },
    width: (Int) -> Dp = { Dp.Unspecified }, style: GlassStyle = remember { GlassStyle() },
    backdrop: GlassLens.Backdrop? = null, content: @Composable (Int) -> Unit
) {
    TabsRow(count, selected, onSelect, modifier, actions, enabled, width, style, backdrop, null, content)
}

/** Optional icon or mixed slots. Content of an action is composed exactly once. */
@Composable
fun GlassTabsWithIcons(
    count: Int, selected: Int, onSelect: (Int) -> Unit, modifier: Modifier = Modifier,
    actions: Set<Int> = emptySet(), enabled: (Int) -> Boolean = { true },
    width: (Int) -> Dp = { Dp.Unspecified }, style: GlassStyle = remember { GlassStyle() },
    backdrop: GlassLens.Backdrop? = null, caption: (@Composable (Int) -> Unit)? = null,
    icon: @Composable (Int) -> Unit
) {
    TabsRow(count, selected, onSelect, modifier, actions, enabled, width, style, backdrop, icon, caption)
}

@Composable
private fun TabsRow(
    count: Int, selected: Int, onSelect: (Int) -> Unit, modifier: Modifier,
    actions: Set<Int>, enabled: (Int) -> Boolean, width: (Int) -> Dp,
    style: GlassStyle, backdrop: GlassLens.Backdrop?, icon: (@Composable (Int) -> Unit)?,
    caption: (@Composable (Int) -> Unit)?
) {
    require(count>0 && selected in 0 until count && selected !in actions)
    val state=rememberGlass(GlassMotion.TABS,style,backdrop)
    val strip=remember(state){ GlassStrip(state.motion,state.lens) }
    val slots=remember(count){ Slots(count) }
    DisposableEffect(strip){ onDispose { strip.release() } }
    fun sync() {
        strip.resize(count)
        for (i in 0 until count) strip.slot(i,slots.left[i],slots.width[i],enabled(i),i in actions)
        strip.sync(selected)
    }
    SideEffect { sync(); state.wake() }
    Row(modifier.then(if(backdrop==null&&state.outer?.source!=null)state.anchor else Modifier).defaultMinSize(minHeight=56.dp).height(IntrinsicSize.Min)
        .selectableGroup()
        .drawWithContent {
            state.frame
            val canvas=drawContext.canvas.nativeCanvas
            sync()
            strip.draw(canvas,size.width,size.height,density,style,state.background(backdrop))
            drawContent()
            if (style.tabMode==GlassStyle.TabMode.ORIGINAL) strip.highlight(canvas,style) { this@drawWithContent.drawContent() }
        }
        .glassDrag(state,true,count,begin={ x,_,_,_ ->
            sync()
            strip.begin(x,selected,style)
        },move={ x,dx -> strip.move(x,dx) },finish={ x,_,_,valid ->
            sync()
            val pick=strip.finish(x,valid,selected,style)
            if (pick>=0 && pick!=selected && pick !in actions && enabled(pick)) onSelect(pick)
            strip.sync(selected)
        }),
        verticalAlignment=Alignment.CenterVertically
    ) {
        repeat(count) { i ->
            val fixed=width(i)
            val space=if (fixed.isSpecified) Modifier.width(fixed) else Modifier.weight(1f)
            val interactive=if (i in actions) Modifier else Modifier
                .glassFocus(style,enabled(i),false)
                .selectable(selected==i,interactionSource=remember { MutableInteractionSource() },
                    indication=null,enabled=enabled(i),role=Role.Tab) {
                    if (i!=selected) onSelect(i)
                }
            val mixed=icon!=null && caption!=null
            fun measureInk(isIcon: Boolean) = Modifier.onPlaced {
                val widths=if(isIcon)slots.art else slots.words
                widths[i]=it.size.width.toFloat()
            }
            fun part(isIcon: Boolean): Modifier {
                if(i in actions || !style.highlight || style.tabMode==GlassStyle.TabMode.ORIGINAL) return Modifier
                return Modifier.drawWithContent {
                    state.frame
                    val y=if(mixed && !isIcon)slots.iconHeight[i] else 0f
                    val pivot=if(mixed) slots.iconHeight[i] else size.height/2
                    strip.part(drawContext.canvas.nativeCanvas,style,i,isIcon,slots.left[i],(if(mixed)slots.top[i] else 0f)+y,
                        (if(mixed)slots.top[i] else 0f)+pivot,if(isIcon)slots.art[i] else slots.words[i]){this@drawWithContent.drawContent()}
                }
            }
            Box(space.fillMaxHeight().onPlaced {
                val x=it.positionInParent().x
                val w=it.size.width.toFloat()
                if (slots.left[i]!=x || slots.width[i]!=w) {
                    slots.left[i]=x; slots.width[i]=w
                    sync(); state.wake()
                }
            }.then(interactive).then(if(mixed) Modifier else part(icon!=null)),contentAlignment=Alignment.Center) {
                if(i in actions || !mixed) {
                    if(i in actions || !style.highlight || style.tabMode==GlassStyle.TabMode.ORIGINAL) {
                        if(icon!=null) icon(i) else caption?.invoke(i)
                    } else Box(measureInk(icon!=null),contentAlignment=Alignment.Center) {
                        if(icon!=null) icon(i) else caption?.invoke(i)
                    }
                } else {
                    Column(Modifier.fillMaxWidth().onPlaced { slots.top[i]=it.positionInParent().y },
                           horizontalAlignment=Alignment.CenterHorizontally) {
                        if(icon!=null) Box(Modifier.fillMaxWidth().onPlaced { slots.iconHeight[i]=it.size.height.toFloat() }
                            .then(part(true)),contentAlignment=Alignment.Center){Box(measureInk(true),contentAlignment=Alignment.Center){icon(i)}}
                        if(caption!=null) Box(Modifier.fillMaxWidth().then(part(false)),
                            contentAlignment=Alignment.Center){Box(measureInk(false),contentAlignment=Alignment.Center){caption(i)}}
                    }
                }
            }
        }
    }
}

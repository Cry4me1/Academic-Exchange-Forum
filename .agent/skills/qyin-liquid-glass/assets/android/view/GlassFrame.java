/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.util.AttributeSet;
import android.view.View;
import android.widget.FrameLayout;

/** A host for existing styling and callbacks. Supply the backdrop in local pixels. */
public abstract class GlassFrame extends FrameLayout {
    protected final GlassLens lens=new GlassLens();
    protected final GlassMotion motion;
    protected final float dp;
    protected GlassStyle style=new GlassStyle();
    protected GlassLens.Backdrop scene;
    private final Paint focus=new Paint(Paint.ANTI_ALIAS_FLAG);

    protected GlassFrame(Context context,AttributeSet attrs,int kind) {
        super(context,attrs);
        dp=getResources().getDisplayMetrics().density;
        motion=new GlassMotion(kind);
        setWillNotDraw(false);setClipToPadding(false);setClipChildren(false);
        setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
    }
    public void setGlassStyle(GlassStyle value){style=new GlassStyle(value);invalidate();}
    private GlassLens.LiveBackdrop live;
    private final Runnable repaint=this::postInvalidateOnAnimation;
    private void follow(GlassLens.Backdrop actual){
        GlassLens.LiveBackdrop next=actual instanceof GlassLens.LiveBackdrop?(GlassLens.LiveBackdrop)actual:null;
        if(next==live)return;
        if(live!=null)live.forget(repaint);
        live=next;
        if(live!=null)live.observe(repaint);
    }
    public void setBackdrop(GlassLens.Backdrop value){
        if(scene!=value)follow(null);
        scene=value;invalidate();
        if(motion.kind==GlassMotion.SURFACE)refreshNested(this);
    }
    private static void refreshNested(android.view.ViewGroup root){
        for(int i=0;i<root.getChildCount();i++){
            View child=root.getChildAt(i);
            if(child instanceof GlassFrame)child.invalidate();
            if(child instanceof android.view.ViewGroup)refreshNested((android.view.ViewGroup)child);
        }
    }
    public String renderer(){return lens.renderer();}
    protected void beforeFrame(){}
    public GlassStyle.Quality effectiveQuality(){return lens.effectiveQuality();}
    private final int[] here=new int[2],there=new int[2];
    private GlassFrame source;
    private final GlassLens.Backdrop fromParent=c->{
        getLocationInWindow(here);source.getLocationInWindow(there);
        c.translate(there[0]-here[0],there[1]-here[1]);source.scene.draw(c);
    };
    protected GlassLens.Backdrop backgroundSource(){
        GlassLens.Backdrop actual=scene!=null?scene:source!=null?source.scene:null;
        if(isAttachedToWindow())follow(actual);
        if(actual instanceof GlassLens.LiveBackdrop&&!((GlassLens.LiveBackdrop)actual).available())return null;
        return scene!=null?scene:source!=null?fromParent:null;
    }
    protected abstract void paintGlass(Canvas canvas);
    @Override protected final void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        GlassFrame outer=null;
        source=null;
        for(android.view.ViewParent p=getParent();p!=null;p=p.getParent()){
            if(p instanceof GlassFrame&&((GlassFrame)p).motion.kind==GlassMotion.SURFACE){
                if(outer==null)outer=(GlassFrame)p;
                if(((GlassFrame)p).scene!=null){source=(GlassFrame)p;break;}
            }
        }
        lens.parent(outer==null?null:outer.style);
        if(getDisplay()!=null)lens.refreshRate(getDisplay().getRefreshRate());
        beforeFrame();
        if(motion.frame(System.nanoTime(),style))postInvalidateOnAnimation();
        lens.frameTime(getDrawingTime()*1000000L);
        paintGlass(canvas);
        if(isFocused()&&!isInTouchMode()){
            focus.setStrokeWidth(dp*2);focus.setStyle(Paint.Style.STROKE);focus.setColor(style.accent);
            canvas.drawRoundRect(dp,dp,getWidth()-dp,getHeight()-dp,getHeight()*.5f,getHeight()*.5f,focus);
        }
    }
    protected void abort(){
        if(motion.held()){motion.end(false,true,style);setPressed(false);invalidate();}
    }
    @Override public void onWindowFocusChanged(boolean hasFocus){super.onWindowFocusChanged(hasFocus);if(!hasFocus)abort();}
    @Override public void setEnabled(boolean enabled){
        if(!enabled&&motion!=null)abort();super.setEnabled(enabled);
    }
    @Override protected void onDetachedFromWindow(){
        abort();follow(null);source=null;motion.idle();lens.release();super.onDetachedFromWindow();
    }
}

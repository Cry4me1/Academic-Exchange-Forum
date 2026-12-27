/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.content.Context;
import android.graphics.Canvas;
import android.util.AttributeSet;
import android.view.*;
import static java.lang.Math.*;

/** Shared gesture ownership. The parent keeps vertical scrolling until a horizontal drag wins. */
public abstract class GlassTrack extends GlassFrame {
    private final GlassRail rail;
    private final int slop;
    private float startX,startY;
    private double startValue;
    private boolean moved;
    protected final boolean toggle;
    protected GlassTrack(Context c, AttributeSet a,boolean toggle) {
        super(c,a,toggle?GlassMotion.SWITCH:GlassMotion.SLIDER);
        this.toggle=toggle;
        rail=new GlassRail(lens);
        slop=ViewConfiguration.get(c).getScaledTouchSlop();
        setMinimumWidth((int)((toggle?58:144)*dp));setMinimumHeight((int)(48*dp));
        setFocusable(true);setClickable(true);
    }
    protected abstract double progress();
    protected abstract void preview(double t);
    protected abstract void commit(double t);
    protected void cancelPreview(){}
    protected boolean rtl(){return getLayoutDirection()==LAYOUT_DIRECTION_RTL;}
    protected void sync(){if(!motion.held())motion.position.t=progress();invalidate();}
    private double value(float x){
        float pad=GlassRail.margin(getWidth(),getHeight(),dp,toggle);
        double span=max(1,getWidth()-pad*2);
        double t=toggle?startValue+(rtl()?-1:1)*(x-startX)/span:
            (rtl()?getWidth()-pad-x:x-pad)/span;
        return GlassMotion.clamp(t,0,1);
    }
    @Override protected void onAttachedToWindow(){
        super.onAttachedToWindow();motion.position.reset(progress());
    }
    @Override protected void paintGlass(Canvas c){
        rail.draw(c,getWidth(),getHeight(),dp,rtl(),motion,style,backgroundSource());
    }
    private void lock(boolean value){
        ViewParent parent=getParent();
        if(parent!=null)parent.requestDisallowInterceptTouchEvent(value);
    }
    @Override protected void abort(){
        if(!motion.held())return;
        motion.position.t=progress();super.abort();lock(false);cancelPreview();
    }
    @Override public boolean onTouchEvent(MotionEvent e){
        if(!isEnabled())return false;
        float x=e.getX(),y=e.getY();
        switch(e.getActionMasked()){
        case MotionEvent.ACTION_DOWN:
            startX=x;startY=y;startValue=progress();moved=false;
            motion.begin(style.reduced());
            setPressed(true);if(!toggle)preview(value(x));invalidate();return true;
        case MotionEvent.ACTION_POINTER_DOWN:case MotionEvent.ACTION_CANCEL:
            abort();return true;
        case MotionEvent.ACTION_MOVE:
            if(!motion.held())return false;
            if(!moved&&hypot(x-startX,y-startY)>slop){
                if(abs(y-startY)>abs(x-startX)){abort();return false;}
                moved=true;lock(true);
            }
            if(moved||!toggle)preview(value(x));invalidate();return true;
        case MotionEvent.ACTION_UP:
            if(!motion.held())return false;
            if(y < -72*dp || y > getHeight()+72*dp){abort();return true;}
            motion.end(false,false,style);setPressed(false);lock(false);
            if(toggle&&!moved)performClick();else commit(value(x));
            sync();return true;
        }
        return motion.held();
    }
}

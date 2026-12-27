/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.content.Context;
import android.graphics.Canvas;
import android.util.AttributeSet;
import android.view.MotionEvent;
import android.view.ViewConfiguration;
import android.widget.Button;

/** Place decorative content inside this frame and keep the real click and long-click handlers. */
public class GlassButton extends GlassFrame {
    private float startX,startY;
    private boolean moved,pointerUp;
    private final int slop;
    public GlassButton(Context c){this(c,null);}
    public GlassButton(Context c,AttributeSet a){
        super(c,a,GlassMotion.BUTTON);
        setFocusable(true);setClickable(true);
        slop=ViewConfiguration.get(c).getScaledTouchSlop();
    }
    @Override public CharSequence getAccessibilityClassName(){return Button.class.getName();}
    @Override protected void paintGlass(Canvas c){
        float w=getWidth(),h=getHeight(),span=Math.min(w,h*1.45f),scale=span/Math.max(1,w);
        lens.draw(c,w/2+span*motion.dx,h/2+span*motion.dy,w,h,1+(motion.sx-1)*scale,motion.sy,motion.pressure,
            motion.dx*4+(2*startX/Math.max(1,w)-1)*(1-scale)*motion.pressure,
            motion.dy*4+(2*startY/Math.max(1,h)-1)*(1-scale)*motion.pressure,
            motion.pulse,GlassLens.BUTTON,style,dp,backgroundSource());
    }
    @Override protected void dispatchDraw(Canvas c){
        float gain=style.contentGain(true),span=Math.min(getWidth(),getHeight()*1.45f)*gain;c.save();c.translate(span*motion.dx,span*motion.dy);
        float mark=gain==1?motion.glyph:1+(motion.glyph-1)*gain;
        c.scale(mark,mark,getWidth()/2f,getHeight()/2f);super.dispatchDraw(c);c.restore();
    }
    @Override public boolean performClick(){
        if(!isEnabled())return false;
        if(!pointerUp&&!motion.held()){
            startX=getWidth()*.5f;startY=getHeight()*.5f;
            motion.begin(style.reduced());motion.end(true,false,style);invalidate();
        }
        return super.performClick();
    }
    private void stopChild(MotionEvent e){
        MotionEvent cancel=MotionEvent.obtain(e);
        cancel.setAction(MotionEvent.ACTION_CANCEL);super.dispatchTouchEvent(cancel);cancel.recycle();
    }
    @Override public boolean dispatchTouchEvent(MotionEvent e){
        if(!isEnabled())return false;
        float x=e.getX(),y=e.getY();
        switch(e.getActionMasked()){
        case MotionEvent.ACTION_DOWN:
            pointerUp=false;startX=x;startY=y;moved=false;motion.begin(style.reduced());invalidate();
            break;
        case MotionEvent.ACTION_MOVE:
            if(!motion.held())return false;
            if(!moved&&Math.hypot(x-startX,y-startY)>slop){moved=true;stopChild(e);}
            float span=Math.max(1,Math.min(getWidth(),getHeight()*1.45f));
            motion.drag((x-startX)/span,(y-startY)/span,style);
            invalidate();if(moved)return true;break;
        case MotionEvent.ACTION_POINTER_DOWN:
            stopChild(e);moved=true;abort();return true;
        case MotionEvent.ACTION_CANCEL:
            abort();break;
        case MotionEvent.ACTION_UP:
            if(!motion.held()){stopChild(e);return true;}
            boolean valid=!moved&&x>=0&&x<getWidth()&&y>=0&&y<getHeight();
            motion.end(valid,!valid,style);invalidate();
            if(!valid){stopChild(e);return true;}
            pointerUp=true;
            boolean result=super.dispatchTouchEvent(e);
            post(()->pointerUp=false);
            return result;
        }
        return super.dispatchTouchEvent(e);
    }
}

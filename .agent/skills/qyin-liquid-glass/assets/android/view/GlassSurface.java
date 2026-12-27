/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Path;
import android.util.AttributeSet;
import android.view.MotionEvent;
import android.view.ViewConfiguration;

/** Put real content in this frame. Child touches, selection and scrolling remain native. */
public class GlassSurface extends GlassFrame {
    /** The host lays out content and owns clicks. No listener is installed on children. */
    public interface ExpansionListener { void layout(float progress,float contentAlpha); }
    private ExpansionListener listener;
    private final GlassMotion.Expansion opening=new GlassMotion.Expansion();
    private boolean animating;
    private long previous;
    private final Runnable advance=new Runnable(){
        public void run(){
            long now=System.nanoTime();
            animating=opening.advance(previous==0?0:(now-previous)*1e-9f,style);
            previous=now;
            if(animating)postOnAnimation(this);
            publishExpansion();
        }
    };
    private void publishExpansion(){
        if(listener!=null)listener.layout(opening.progress(),opening.contentAlpha());
    }
    public void setExpansionListener(ExpansionListener value){listener=value;publishExpansion();}
    public float expansion(){return opening.progress();}
    public void seekExpansion(float progress){
        opening.seek(progress);removeCallbacks(advance);animating=false;publishExpansion();
    }
    public void expand(boolean open){
        opening.expand(open,style);
        if(style.reduced()){seekExpansion(open?1:0);return;}
        if(!animating){
            animating=true;previous=0;
            if(isAttachedToWindow())postOnAnimation(advance);
        }
    }
    public boolean releaseExpansion(float speed){
        boolean open=opening.release(speed,style);expand(open);return open;
    }
    @Override protected void onAttachedToWindow(){
        super.onAttachedToWindow();
        if(animating){previous=0;postOnAnimation(advance);}
    }
    private float x,y,x0,y0,light;
    private boolean moved;
    private final int slop;
    private final Runnable clearLight=()->{light=0;invalidate();};
    public GlassSurface(Context context){this(context,null);}
    public GlassSurface(Context context,AttributeSet attrs){
        super(context,attrs,GlassMotion.SURFACE);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_AUTO);
        slop=ViewConfiguration.get(context).getScaledTouchSlop();
    }
    public void setGlassPath(Path clip){lens.clip(clip==null?null:new Path(clip));invalidate();}
    @Override protected void paintGlass(Canvas canvas){
        float w=getWidth(),h=getHeight();
        if(w<=0||h<=0)return;
        float a=motion.pressure;
        if(style.appearance==GlassStyle.Appearance.INTERACTION&&hasFocus())a=1;
        float sx=1+(motion.sx-1)*.24f*Math.min(1,160*dp/w);
        float sy=1+(motion.sy-1)*.24f*Math.min(1,160*dp/h);
        lens.draw(canvas,w/2+motion.dx*9*dp,h/2+motion.dy*9*dp,w,h,sx,sy,a,
            (2*x/w-1)*a,(2*y/h-1)*a,motion.pulse*.24f,GlassLens.PANEL,style,dp,backgroundSource());
        if(light>0&&(style.appearance==GlassStyle.Appearance.PERSISTENT||a>0))
            lens.glint(canvas,x,y,dp,light);
    }
    @Override protected void dispatchDraw(Canvas c){
        float distance=style.contentGain(false)*9*dp;
        if(distance==0||hasFocus()){super.dispatchDraw(c);return;}
        int save=c.save();
        try{c.translate(motion.dx*distance,motion.dy*distance);super.dispatchDraw(c);}
        finally{c.restoreToCount(save);}
    }
    private void glow(MotionEvent e){
        if(!isEnabled()||!style.glint||style.reduced())return;
        x=e.getX();y=e.getY();light=1;
        removeCallbacks(clearLight);postDelayed(clearLight,180);invalidate();
    }
    @Override public boolean dispatchHoverEvent(MotionEvent e){
        if(e.getActionMasked()==MotionEvent.ACTION_HOVER_EXIT)clearLight.run();
        else glow(e);
        return super.dispatchHoverEvent(e);
    }
    @Override public boolean dispatchTouchEvent(MotionEvent e){
        // Never take a stream away from a child just to move a light.
        boolean accepted=super.dispatchTouchEvent(e);
        if(!accepted&&e.getActionMasked()==MotionEvent.ACTION_DOWN)glow(e);
        return accepted;
    }
    @Override public boolean onTouchEvent(MotionEvent e){
        if(!isEnabled()||!isClickable())return super.onTouchEvent(e);
        x=e.getX();y=e.getY();
        switch(e.getActionMasked()){
        case MotionEvent.ACTION_DOWN:
            x0=x;y0=y;moved=false;motion.begin(style.reduced());break;
        case MotionEvent.ACTION_MOVE:
            if(!motion.held())break;
            moved|=Math.hypot(x-x0,y-y0)>slop;
            float n=Math.max(1,Math.min(getWidth(),getHeight()));
            motion.drag((x-x0)/n,(y-y0)/n,style);break;
        case MotionEvent.ACTION_UP:
            if(motion.held())motion.end(!moved,false,style);break;
        case MotionEvent.ACTION_CANCEL:case MotionEvent.ACTION_POINTER_DOWN:
            abort();break;
        }
        invalidate();
        return super.onTouchEvent(e);
    }
    @Override protected void onDetachedFromWindow(){
        removeCallbacks(advance);removeCallbacks(clearLight);light=0;super.onDetachedFromWindow();
    }
}

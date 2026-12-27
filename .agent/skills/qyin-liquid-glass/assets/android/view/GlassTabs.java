/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.content.Context;
import android.graphics.Canvas;
import android.util.AttributeSet;
import android.view.*;
import java.util.HashSet;
import static java.lang.Math.*;

/** One measured row. Positive child widths are fixed, the remaining children share free space. */
public class GlassTabs extends GlassFrame {
    public interface Listener { void onSelect(int slot); }
    private final HashSet<View> actions=new HashSet<>();
    private final GlassStrip strip=new GlassStrip(motion,lens);
    private final int slop;
    private Listener listener;
    private int selected=0;
    private float startX,startY;
    private boolean moved;

    public GlassTabs(Context c){this(c,null);}
    public GlassTabs(Context c,AttributeSet a){
        super(c,a,GlassMotion.TABS);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        setMinimumHeight(round(dp*56));setMinimumWidth(round(dp*144));
        slop=ViewConfiguration.get(c).getScaledTouchSlop();
    }
    public void setListener(Listener listener){this.listener=listener;}
    public void addTab(View label){addTab(label,0);}
    public void addTab(View label,int widthPx){
        addView(label,new LayoutParams(widthPx,LayoutParams.MATCH_PARENT));
    }
    public void addAction(View button,int widthPx){
        actions.add(button);addTab(button,widthPx);
    }
    @Override public void onViewAdded(View child){
        super.onViewAdded(child);
        if(actions.contains(child))return;
        child.setFocusable(true);
        if(!child.hasOnClickListeners())child.setOnClickListener(v->{
            int i=indexOfChild(v);
            if(!isEnabled()||!v.isEnabled()||i<0||selected==i)return;
            setSelectedIndex(i);if(listener!=null)listener.onSelect(i);
        });
        child.setSelected(selected==indexOfChild(child));
    }
    @Override public void onViewRemoved(View child){
        abort();actions.remove(child);super.onViewRemoved(child);
    }
    public void setSelectedIndex(int index){
        if(index<0||index>=getChildCount()||actions.contains(getChildAt(index)))return;
        selected=index;
        for(int i=0;i<getChildCount();i++)
            if(!actions.contains(getChildAt(i)))getChildAt(i).setSelected(i==index);
        strip.sync(index);invalidate();
    }
    public int getSelectedIndex(){return selected;}
    @Override protected void onMeasure(int ws,int hs){
        int n=getChildCount(),fixed=0,flex=0;
        for(int i=0;i<n;i++){
            View child=getChildAt(i);if(child.getVisibility()==GONE)continue;
            int width=child.getLayoutParams().width;
            if(width>0)fixed+=width;else flex++;
        }
        int w=resolveSize(max(getSuggestedMinimumWidth(),fixed+round(flex*64*dp))+getPaddingLeft()+getPaddingRight(),ws);
        int h=resolveSize(getSuggestedMinimumHeight()+getPaddingTop()+getPaddingBottom(),hs);
        setMeasuredDimension(w,h);
        int free=max(0,w-getPaddingLeft()-getPaddingRight()-fixed);
        for(int i=0;i<n;i++){
            View child=getChildAt(i);if(child.getVisibility()==GONE)continue;
            int width=child.getLayoutParams().width;
            if(width<=0){width=free/flex--;free-=width;}
            child.measure(MeasureSpec.makeMeasureSpec(width,MeasureSpec.EXACTLY),
                MeasureSpec.makeMeasureSpec(max(0,h-getPaddingTop()-getPaddingBottom()),MeasureSpec.EXACTLY));
        }
    }
    @Override protected void onLayout(boolean changed,int l,int t,int r,int b){
        if(changed)abort();
        boolean rtl=getLayoutDirection()==LAYOUT_DIRECTION_RTL;
        int x=rtl?getWidth()-getPaddingRight():getPaddingLeft();
        for(int i=0;i<getChildCount();i++){
            View v=getChildAt(i);if(v.getVisibility()==GONE)continue;
            int w=v.getMeasuredWidth();if(rtl)x-=w;
            v.layout(x,getPaddingTop(),x+w,getPaddingTop()+v.getMeasuredHeight());
            if(!rtl)x+=w;
        }
        beforeFrame();
    }
    @Override protected void beforeFrame(){
        strip.resize(getChildCount());
        for(int i=0;i<getChildCount();i++){
            View v=getChildAt(i);
            strip.slot(i,v.getLeft(),v.getVisibility()==VISIBLE?v.getWidth():0,v.isEnabled(),actions.contains(v));
        }
        strip.sync(selected);
    }
    @Override protected void paintGlass(Canvas c){strip.draw(c,getWidth(),getHeight(),dp,style,backgroundSource());}
    /** Optional mixed slot. Add the icon and caption as direct children. */
    private static float inkWidth(View v){
        if(v instanceof android.widget.TextView){
            android.widget.TextView t=(android.widget.TextView)v;
            android.text.Layout layout=t.getLayout();
            if(layout==null||layout.getLineCount()!=1||layout.getEllipsisCount(0)>0)return v.getWidth();
            return layout.getLineWidth(0)+t.getCompoundPaddingLeft()+t.getCompoundPaddingRight();
        }
        if(v instanceof android.widget.ImageView){
            android.widget.ImageView image=(android.widget.ImageView)v;
            if(image.getDrawable()!=null){
                android.graphics.Matrix matrix=image.getImageMatrix();
                float diameter=matrix.mapRadius(image.getDrawable().getBounds().width());
                return Math.min(v.getWidth(),diameter);
            }
        }
        return 0;
    }
    public static class Label extends android.widget.LinearLayout {
        public Label(Context context){
            super(context);setOrientation(VERTICAL);setGravity(Gravity.CENTER);
            setClipChildren(false);
        }
        private boolean animating;
        private double lastPos,lastSize;
        private float lastSx,lastSy,lastPressure;
        private GlassStyle previous;
        // A hardware display list for this nested group may outlive its parent frame.
        private void follow(GlassTabs owner){
            GlassMotion motion=owner.motion;
            if(previous==owner.style&&lastPos==motion.position.x&&lastSize==motion.size.x&&
               lastSx==motion.sx&&lastSy==motion.sy&&lastPressure==motion.pressure)return;
            previous=owner.style;lastPos=motion.position.x;lastSize=motion.size.x;
            lastSx=motion.sx;lastSy=motion.sy;lastPressure=motion.pressure;
            invalidate();
        }
        @Override protected boolean drawChild(Canvas c,View v,long time){
            if(!(getParent() instanceof GlassTabs))return super.drawChild(c,v,time);
            GlassTabs bar=(GlassTabs)getParent();
            int i=bar.indexOfChild(this);
            if(!bar.strip.enhances(bar.style,i))return super.drawChild(c,v,time);
            boolean icon=!(v instanceof android.widget.TextView);
            float y=getTop()+(icon?v.getBottom():v.getTop());
            animating=false;
            bar.strip.part(c,bar.style,i,icon,getLeft(),getTop(),y,inkWidth(v),()->animating|=super.drawChild(c,v,time));
            return animating;
        }
    }
    private boolean animating;
    @Override protected boolean drawChild(Canvas c,View v,long time){
        if(v instanceof Label&&c.isHardwareAccelerated())((Label)v).follow(this);
        int i=indexOfChild(v);
        if(v instanceof Label||!strip.enhances(style,i))return super.drawChild(c,v,time);
        animating=false;
        strip.part(c,style,i,v instanceof android.widget.ImageView,0,0,(v.getTop()+v.getBottom())*.5f,inkWidth(v),
            ()->animating|=super.drawChild(c,v,time));
        return animating;
    }
    @Override protected void dispatchDraw(Canvas c){
        super.dispatchDraw(c);
        if(style.tabMode!=GlassStyle.TabMode.ORIGINAL)return;
        strip.highlight(c,style,()->{
            for(int i=0;i<getChildCount();i++){
                View v=getChildAt(i);
                if(v.getVisibility()==VISIBLE&&!actions.contains(v))drawChild(c,v,getDrawingTime());
            }
        });
    }
    @Override public boolean onInterceptTouchEvent(MotionEvent e){
        if(!isEnabled())return true;
        if(e.getActionMasked()!=MotionEvent.ACTION_DOWN)return motion.held();
        for(View v:actions)if(v.getVisibility()==VISIBLE&&e.getX()>=v.getLeft()&&e.getX()<v.getRight())return false;
        return true;
    }
    private void lock(boolean flag){if(getParent()!=null)getParent().requestDisallowInterceptTouchEvent(flag);}
    @Override protected void abort(){
        if(motion.held()){
            strip.finish(0,false,selected,style);lock(false);setPressed(false);invalidate();
        }
    }
    @Override public boolean onTouchEvent(MotionEvent e){
        if(!isEnabled())return false;
        float x=e.getX(),y=e.getY();
        switch(e.getActionMasked()){
        case MotionEvent.ACTION_DOWN:
            beforeFrame();startX=x;startY=y;moved=false;
            if(!strip.begin(x,selected,style))return false;
            setPressed(true);invalidate();return true;
        case MotionEvent.ACTION_MOVE:
            if(!motion.held())return false;
            if(!moved&&hypot(x-startX,y-startY)>slop){
                if(abs(y-startY)>abs(x-startX)){abort();return false;}
                moved=true;lock(true);
            }
            strip.move(x,x-startX);invalidate();return true;
        case MotionEvent.ACTION_CANCEL:case MotionEvent.ACTION_POINTER_DOWN:
            abort();return true;
        case MotionEvent.ACTION_UP:
            if(!motion.held())return false;
            beforeFrame();
            int i=strip.finish(x,y>=-72*dp&&y<=getHeight()+72*dp,selected,style);
            lock(false);setPressed(false);
            if(i>=0&&i!=selected&&strip.available(i))getChildAt(i).performClick();
            strip.sync(selected);invalidate();return true;
        }
        return motion.held();
    }
    @Override protected void onDetachedFromWindow(){strip.release();super.onDetachedFromWindow();}
}

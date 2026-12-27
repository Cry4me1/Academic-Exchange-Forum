/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.util.AttributeSet;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.SeekBar;
import static java.lang.Math.*;

/** A step of zero is continuous. Set deferred for media seeking; preview never commits by itself. */
public class GlassSlider extends GlassTrack {
    public interface Listener {
        default void onPreview(float value){}
        default void onChange(float value){}
        default void onCommit(float value){}
        default void onCancel(float originalOrLiveValue){}
    }
    private float low=0,high=1,step=0,value=0;
    private boolean deferred;
    private Listener listener;

    public GlassSlider(Context c){this(c,null);}
    public GlassSlider(Context c,AttributeSet a){super(c,a,false);}
    public void setRange(float min,float max,float step){
        if(!(max>min)||!(step>=0)||Float.isInfinite(max-min)||Float.isInfinite(step))
            throw new IllegalArgumentException("Use a finite increasing range and non-negative step");
        abort();low=min;high=max;this.step=step;setValue(value);
    }
    public void setDeferred(boolean deferred){this.deferred=deferred;}
    public void setListener(Listener listener){this.listener=listener;}
    private float snap(double v){
        if(v>=high)return high;
        return (float)GlassMotion.clamp(step>0?low+round((v-low)/step)*(double)step:v,low,high);
    }
    public void setValue(float v){
        if(Float.isNaN(v))return;
        value=snap(v);sync();
    }
    public float getValue(){return value;}
    private float from(double t){return snap(low+t*(high-low));}
    @Override protected double progress(){return (value-low)/(high-low);}
    private void apply(float next){
        if(next!=value){
            value=next;
            if(listener!=null)listener.onChange(value);
            sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_SELECTED);
        }
    }
    @Override protected void preview(double t){
        float v=from(t);
        motion.position.t=(v-low)/(high-low);
        if(listener!=null)listener.onPreview(v);
        if(!deferred&&motion.held())apply(v);
    }
    @Override protected void commit(double t){
        apply(from(t));sync();if(listener!=null)listener.onCommit(value);
    }
    @Override protected void cancelPreview(){if(listener!=null)listener.onCancel(value);}
    private boolean adjust(float next){
        if(!isEnabled()||Float.isNaN(next))return false;
        commit((next-low)/(high-low));return true;
    }
    private float increment(){return step>0?step:(high-low)/20;}
    @Override public boolean onKeyDown(int key,KeyEvent event){
        switch(key){
        case KeyEvent.KEYCODE_DPAD_LEFT:return adjust(value+(rtl()?1:-1)*increment());
        case KeyEvent.KEYCODE_DPAD_RIGHT:return adjust(value+(rtl()?-1:1)*increment());
        case KeyEvent.KEYCODE_MOVE_HOME:return adjust(low);
        case KeyEvent.KEYCODE_MOVE_END:return adjust(high);
        }
        return super.onKeyDown(key,event);
    }
    @Override public CharSequence getAccessibilityClassName(){return SeekBar.class.getName();}
    @Override public void onInitializeAccessibilityNodeInfo(AccessibilityNodeInfo n){
        super.onInitializeAccessibilityNodeInfo(n);
        n.setRangeInfo(AccessibilityNodeInfo.RangeInfo.obtain(AccessibilityNodeInfo.RangeInfo.RANGE_TYPE_FLOAT,low,high,value));
        n.setScrollable(true);n.setClickable(false);
        n.removeAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_CLICK);
        if(!isEnabled())return;
        if(value<high)n.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SCROLL_FORWARD);
        if(value>low)n.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SCROLL_BACKWARD);
        if(Build.VERSION.SDK_INT>=24)n.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS);
    }
    @Override public boolean performAccessibilityAction(int action,Bundle b){
        if(action==AccessibilityNodeInfo.ACTION_SCROLL_FORWARD)return adjust(value+increment());
        if(action==AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD)return adjust(value-increment());
        if(Build.VERSION.SDK_INT>=24&&action==AccessibilityNodeInfo.AccessibilityAction.ACTION_SET_PROGRESS.getId()
            && b!=null && b.containsKey(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE))
            return adjust(b.getFloat(AccessibilityNodeInfo.ACTION_ARGUMENT_PROGRESS_VALUE));
        return super.performAccessibilityAction(action,b);
    }
}

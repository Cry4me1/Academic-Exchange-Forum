/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.content.Context;
import android.util.AttributeSet;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.Checkable;

/** setChecked is a silent host update. The listener handles only real user requests. */
public class GlassSwitch extends GlassTrack implements Checkable {
    public interface Listener { void onChange(boolean next); }
    private boolean checked;
    private Listener listener;
    public GlassSwitch(Context c){this(c,null);}
    public GlassSwitch(Context c,AttributeSet a){super(c,a,true);}
    public void setListener(Listener listener){this.listener=listener;}
    @Override public void setChecked(boolean value){
        boolean changed=value!=checked;
        checked=value;sync();refreshDrawableState();
        if(changed)sendAccessibilityEvent(AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED);
    }
    @Override public boolean isChecked(){return checked;}
    @Override public void toggle(){setChecked(!checked);}
    @Override protected double progress(){return checked?1:0;}
    @Override protected void preview(double t){motion.position.t=t;}
    @Override protected void commit(double t){
        boolean next=t>=.5;
        if(next==checked)return;
        setChecked(next);if(listener!=null)listener.onChange(next);
    }
    @Override public boolean performClick(){
        if(!isEnabled())return false;
        commit(1-progress());super.performClick();return true;
    }
    @Override protected int[] onCreateDrawableState(int extraSpace){
        int[] state=super.onCreateDrawableState(extraSpace+1);
        return checked?mergeDrawableStates(state,new int[]{android.R.attr.state_checked}):state;
    }
    @Override public CharSequence getAccessibilityClassName(){return android.widget.Switch.class.getName();}
    @Override public void onInitializeAccessibilityNodeInfo(AccessibilityNodeInfo n){
        super.onInitializeAccessibilityNodeInfo(n);n.setCheckable(true);n.setChecked(checked);
    }
}

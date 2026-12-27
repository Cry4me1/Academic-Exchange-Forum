/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.graphics.*;
import static java.lang.Math.*;

/** Shared slider/switch drawing. Values are normalized to the range 0..1. */
public final class GlassRail {
    private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF rect=new RectF();
    private float cx,cy,width,height,density,t;
    private int accent;
    private boolean toggle,rtl;
    private final GlassLens lens;
    public GlassRail(GlassLens lens){this.lens=lens;}
    public static float margin(float w,float h,float dp,boolean toggle){
        return toggle ? min(w/3,min(h/2,17*dp)) : min(w*.24f,21*dp);
    }
    private void rail(Canvas c){
        float r=toggle ? min(17*density,min(height/2,width/3)) : min(3*density,height/2);
        float pad=toggle?0:margin(width,height,density,false);
        rect.set(pad,cy-r,width-pad,cy+r);
        paint.setColor(0x468B9CB2);
        c.drawRoundRect(rect,r,r,paint);
        paint.setColor(accent);
        if(toggle){paint.setAlpha(round(t*210));}
        else if(rtl)rect.left=cx;else rect.right=cx;
        c.drawRoundRect(rect,r,r,paint);
    }
    public void draw(Canvas c,float w,float h,float dp,boolean rightToLeft,GlassMotion motion,
                     GlassStyle style,GlassLens.Backdrop scene){
        width=w;height=h;density=dp;toggle=motion.kind==GlassMotion.SWITCH;rtl=rightToLeft;
        accent=style.accent;
        float pad=margin(w,h,dp,toggle);
        float tw=toggle?max(1,2*pad-6*dp):2*pad;
        float th=toggle?tw:min(29*dp,h);
        t=(float)GlassMotion.clamp(motion.position.x,0,1);
        cx=pad+(rtl?1-t:t)*(w-2*pad);cy=h*.5f;
        rail(c);
        if(scene==null||style.quality==GlassStyle.Quality.LIGHT||style.appearance==GlassStyle.Appearance.INTERACTION){
            paint.setColor(style.foreground);
            if(style.appearance==GlassStyle.Appearance.INTERACTION)
                paint.setAlpha(round(255*(1-motion.pressure)));
            else paint.setAlpha(toggle?140:110);
            c.drawCircle(cx,cy,th*(toggle?.46f:.31f),paint);
        }
        GlassLens.Backdrop patch=scene==null?null:local->{
            int save=local.save();
            try{scene.draw(local);}finally{local.restoreToCount(save);}
            rail(local);
        };
        lens.draw(c,cx,cy,tw,th,motion.sx,motion.sy,motion.pressure,
            (float)GlassMotion.clamp(motion.position.v/12,-1,1),0,0,GlassLens.THUMB,style,dp,patch);
    }
}

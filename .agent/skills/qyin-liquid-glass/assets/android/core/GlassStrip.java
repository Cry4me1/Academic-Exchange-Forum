/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import android.graphics.*;
import static java.lang.Math.*;

/** Slot indices follow host order, including independent actions. Geometry is measured in pixels. */
public final class GlassStrip {
    private final GlassMotion m;
    private final GlassLens base,pill=new GlassLens();
    private final Path clip=new Path();
    private final RectF area=new RectF();
    private final Paint ink=new Paint();
    private final PorterDuffXfermode overlay=new PorterDuffXfermode(PorterDuff.Mode.SRC_IN);
    private float[] centers={}, widths={};
    private boolean[] active={},actions={};
    private float stride=1,origin,lightOffset;
    private double low,high,grab;
    private int from=-1;
    private boolean initial=true,visible;
    public GlassStrip(GlassMotion motion,GlassLens lens){m=motion;base=lens;}
    public void resize(int n){
        if(centers.length==n)return;
        centers=new float[n];widths=new float[n];active=new boolean[n];actions=new boolean[n];
        initial=true;
    }
    public void slot(int index,float left,float width,boolean enabled,boolean action){
        centers[index]=left+width/2;widths[index]=width;
        active[index]=enabled&&!action&&width>0;actions[index]=action;
    }
    public boolean available(int i){return i>=0&&i<active.length&&active[i];}
    private double unit(float x){return (x-origin)/stride;}
    private int nearest(double x){
        int result=-1;
        double d=Double.MAX_VALUE;
        for(int i=0;i<active.length;i++){
            if(!active[i])continue;
            double diff=abs(unit(centers[i])-x);
            if(diff<d-.00001||(abs(diff-d)<.00001&&abs(i-from)<abs(result-from))){
                result=i;d=diff;
            }
        }
        return result;
    }
    public void sync(int selected){
        if(m.held())return;
        int left=-1,right=-1;
        for(int i=0;i<centers.length;i++)if(active[i]){
            if(left<0||centers[i]<centers[left])left=i;
            if(right<0||centers[i]>centers[right])right=i;
        }
        visible=left>=0&&selected>=0&&selected<centers.length&&widths[selected]>0&&!actions[selected];
        if(!visible){initial=true;return;}
        stride=max(1,widths[left]);origin=centers[left];low=0;high=unit(centers[right]);
        m.position.t=unit(centers[selected]);m.size.t=widths[selected];
        if(initial){initial=false;m.position.reset(m.position.t);m.size.reset(m.size.t);}
    }
    public boolean begin(float x,int selected,GlassStyle style){
        sync(selected);
        if(!visible)return false;
        for(int i=0;i<centers.length;i++)
            if(!active[i]&&widths[i]>0&&abs(centers[i]-x)<widths[i]/2)return false;
        from=selected;
        double t=unit(x);
        int next=nearest(t);
        if(next<0)return false;
        m.begin(style.reduced());
        m.position.tune(39*GlassMotion.clamp(style.follow,.35,2),.86);
        m.position.t=abs(t-m.position.x)<.51?m.position.x:unit(centers[next]);
        m.size.t=widths[next];grab=t-m.position.t;
        lightOffset=(float)GlassMotion.clamp(grab*1.6,-.72,.72);return true;
    }
    public void move(float x,float delta){
        double weight=max(0,1-abs(delta)/stride*2);
        lightOffset=(float)GlassMotion.clamp(grab*1.6,-.72,.72)*(float)weight;
        double t=unit(x)-grab*weight;
        double bounded=GlassMotion.clamp(t,low,high);
        m.position.t=bounded+.18*tanh(t-bounded);
        int next=nearest(t);
        if(next>=0)m.size.t=widths[next];
    }
    public int finish(float x,boolean valid,int selected,GlassStyle style){
        if(!m.held())return -1;
        int next=valid?nearest(unit(x)):-1;
        int target=next>=0?next:selected;
        if(target>=0&&target<centers.length){
            m.position.t=unit(centers[target]);m.size.t=widths[target];
        }
        m.end(false,!valid,style);
        return next;
    }
    public void draw(Canvas c,float w,float h,float dp,GlassStyle s,GlassLens.Backdrop scene){
        float a=m.pressure;
        boolean reveal=s.appearance==GlassStyle.Appearance.INTERACTION;
        base.draw(c,w/2,h/2,w,h,1,1,reveal?a:a*.35f,0,0,0,GlassLens.BASE,s,dp,scene);
        clip.reset();
        if(!visible||m.size.x<=0)return;
        float cx=origin+(float)m.position.x*stride,tw=(float)m.size.x,th=max(1,h-12*dp);
        base.shareWith(pill);
        float light=(float)GlassMotion.clamp(m.position.v/12,-1,1);
        if(s.glint&&!s.reduced()&&s.tabMode!=GlassStyle.TabMode.ORIGINAL)
            light+=lightOffset*min(1,max(0,a))*(1-abs(light));
        pill.draw(c,cx,h/2,tw,th,m.sx,m.sy,a,light,
            0,0,GlassLens.PILL,s,dp,scene);
        float rw=tw*m.sx/2,rh=th*m.sy/2;
        area.set(cx-rw,h/2-rh,cx+rw,h/2+rh);
        float r=min(tw,th)/2;
        clip.addRoundRect(area,s.tabMode==GlassStyle.TabMode.ORIGINAL?rh:r*m.sx,
            s.tabMode==GlassStyle.TabMode.ORIGINAL?rh:r*m.sy,Path.Direction.CW);
    }
    /** Foreground only. All coordinates are local to the strip, including the part pivot. */
    private static float ease(float value){
        float x=min(1,max(0,value));return x*x*(3-2*x);
    }
    public boolean enhances(GlassStyle s,int slot){
        return s.highlight && s.tabMode!=GlassStyle.TabMode.ORIGINAL && available(slot) &&
            !clip.isEmpty() && (s.appearance!=GlassStyle.Appearance.INTERACTION||m.pressure>0);
    }
    private final Paint tint=new Paint();
    private final PorterDuffXfermode atop=new PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP);
    private final RectF layer=new RectF();
    public void part(Canvas canvas,GlassStyle s,int slot,boolean icon,float left,float top,
                     float pivotY,Runnable draw){
        part(canvas,s,slot,icon,left,top,pivotY,0,draw);
    }
    // Width is supplied by layout, never by reading pixels in the animation.
    public void part(Canvas canvas,GlassStyle s,int slot,boolean icon,float left,float top,
                     float pivotY,float contentWidth,Runnable draw){
        if(!enhances(s,slot)){draw.run();return;}
        float dx=centers[slot]-area.centerX(),gap=abs(dx),reach=(widths[slot]+area.width())*.5f;
        if(gap>=reach){draw.run();return;}
        boolean lens=s.tabMode==GlassStyle.TabMode.LENS;
        float f=s.appearance==GlassStyle.Appearance.INTERACTION?min(1,max(0,m.pressure)):1;
        float rim=lens?ease((gap/max(1,area.width()/2)-.28f)/.69f):0;
        float gain=lens?1-.61f*rim:ease(1-gap/max(1,reach));
        float maxScale=icon?1.2f:1.15f,value=icon?s.tabIconScale:s.tabTextScale;
        float zoom=Float.isNaN(value)?0:(min(maxScale,max(1,value))-1)*gain*f;
        float shift=lens?dx*(1-.90f*rim):0;
        if(contentWidth>0){
            float spare=widths[slot]*.94f-contentWidth;
            zoom=min(zoom,max(0,spare/(contentWidth+2*abs(shift))));
        }
        float offset=shift*zoom;
        int saved=canvas.save();
        try{
            canvas.translate(-left,-top);
            // Smooth mode scales once. Recolour just the portion inside the lens.
            // Lens mode keeps the outside at original size.
            boolean two=lens||!s.tabMask;
            if(two){
                int outside=canvas.save();
                if(s.tabMask)canvas.clipPath(clip,Region.Op.DIFFERENCE);
                canvas.translate(left,top);draw.run();canvas.restoreToCount(outside);
                if(!canvas.clipPath(clip))return;
            }
            if(s.tabAccent){
                float pad=widths[slot]*.16f;
                layer.set(centers[slot]-widths[slot]/2-pad,-area.height(),
                          centers[slot]+widths[slot]/2+pad,area.centerY()*2+area.height());
                canvas.saveLayer(layer,null);
            }
            int inner=canvas.save();
            canvas.translate(offset,0);canvas.scale(1+zoom,1+zoom,centers[slot],pivotY);
            canvas.translate(left,top);draw.run();canvas.restoreToCount(inner);
            if(s.tabAccent){
                canvas.clipPath(clip);
                tint.setColor(s.accent);tint.setAlpha(round(f*Color.alpha(s.accent)));
                tint.setXfermode(atop);canvas.drawRect(area,tint);
            }
        }finally{canvas.restoreToCount(saved);}
    }
    /** Repaint only the covered part of transparent monochrome labels. No duplicate accessibility nodes. */
    public void highlight(Canvas canvas,GlassStyle s,Runnable drawLabels){
        if(!s.highlight||!s.tabAccent||clip.isEmpty())return;
        float f=s.appearance==GlassStyle.Appearance.INTERACTION?m.pressure:1;
        if(f<=0)return;
        int saved=canvas.save();
        try{
            canvas.clipPath(clip);
            for(int i=0;i<actions.length;i++)if(actions[i]&&widths[i]>0){
                float half=widths[i]/2;
                canvas.clipRect(centers[i]-half,area.top,centers[i]+half,area.bottom,Region.Op.DIFFERENCE);
            }
            canvas.saveLayerAlpha(area,round(f*255));
            drawLabels.run();
            ink.setColor(s.accent);ink.setXfermode(overlay);canvas.drawRect(area,ink);
        }finally{canvas.restoreToCount(saved);}
    }
    public void release(){pill.release();}
}

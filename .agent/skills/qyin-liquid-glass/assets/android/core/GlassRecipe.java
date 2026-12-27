/* Copyright (c) 2026 Qyin24 | SPDX-License-Identifier: MIT */
package com.qyin.liquidglass;

import java.util.*;
import org.json.*;
import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.io.StringReader;

/** Optional. Parse once, then resolve against explicit project targets outside the draw pass. */
public final class GlassRecipe {
    private final JSONObject root;
    private static final List<String> TYPES=Arrays.asList("surface","button","tabs","slider","switch");
    private static final List<String> RESERVED=Arrays.asList("prototype","constructor","toString",
        "valueOf","hasOwnProperty","isPrototypeOf","propertyIsEnumerable","toLocaleString");
    private static void require(boolean ok,String key)throws JSONException{
        if(!ok)throw new JSONException("Invalid Qyin recipe · "+key);
    }
    private static boolean name(String key){
        return key!=null&&key.matches("[A-Za-z][A-Za-z0-9_-]{0,63}")&&!RESERVED.contains(key);
    }
    private static List<String> keys(JSONObject o,String... allowed)throws JSONException{
        require(o.length()<=256,"length");
        ArrayList<String> keys=new ArrayList<>();
        for(Iterator<String> it=o.keys();it.hasNext();){
            String key=it.next();
            require(allowed.length==0?name(key)
                    :Arrays.asList(allowed).contains(key),key);
            keys.add(key);
        }
        return keys;
    }
    private static float number(Object v,String k,double min,double max)throws JSONException{
        require(v instanceof Number,k);
        double x=((Number)v).doubleValue();
        require(x>=min&&x<=max,k);
        return (float)x;
    }
    private static boolean flag(Object v,String k)throws JSONException{
        require(v instanceof Boolean,k);return (Boolean)v;
    }
    private static String option(Object v,String k,String... values)throws JSONException{
        require(v instanceof String&&Arrays.asList(values).contains(v),k);
        return ((String)v).toUpperCase(Locale.ROOT);
    }
    private static void apply(GlassStyle s,JSONObject o,String theme,boolean layer)throws JSONException{
        if(o==null)return;
        for(String k:keys(o)){
            Object v=o.get(k);
            switch(k){
            case "tabMode":s.tabMode=GlassStyle.TabMode.valueOf(option(v,k,"smooth","lens","original"));break;
            case "tabIconScale":s.tabIconScale=number(v,k,1,1.2);break;
            case "tabTextScale":s.tabTextScale=number(v,k,1,1.15);break;
            case "tabMask":s.tabMask=flag(v,k);break;
            case "tabAccent":s.tabAccent=flag(v,k);break;
            case "contentMotion":s.contentMotion=GlassStyle.ContentMotion.valueOf(option(v,k,"auto","follow","subtle","fixed"));break;
            case "reflection":s.reflection=GlassStyle.Reflection.valueOf(option(v,k,"crystal","soft","subtle"));break;
            case "quality":s.quality=GlassStyle.Quality.valueOf(option(v,k,"auto","high","standard","light"));break;
            case "appearance":s.appearance=GlassStyle.Appearance.valueOf(option(v,k,"persistent","interaction"));break;
            case "nesting":s.nesting=GlassStyle.Nesting.valueOf(option(v,k,"blend","through","inherit"));break;
            case "glint":s.glint=flag(v,k);break;
            case "ambient":s.ambient=flag(v,k);break;
            case "reduceMotion":s.reduceMotion=flag(v,k);break;
            case "clarity":s.clarity=number(v,k,0,1);break;
            case "smoothing":s.smoothing=number(v,k,0,1);break;
            case "material":s.material=number(v,k,0,1);break;
            case "damping":s.damping=number(v,k,.65,1.5);break;
            case "release":s.release=number(v,k,.35,2);break;
            case "follow":s.follow=number(v,k,.35,2);break;
            case "frost":s.frost=number(v,k,0,2);break;
            case "thickness":s.thickness=number(v,k,0,2);break;
            case "refraction":s.refraction=number(v,k,0,2);break;
            case "opacity":s.opacity=number(v,k,0,2);break;
            case "elasticity":s.elasticity=number(v,k,0,2);break;
            case "stretch":s.stretch=number(v,k,0,2);break;
            case "shine":s.shine=number(v,k,0,2);break;
            case "light":case "dark":
                require(layer,k);
                if(theme==null)apply(new GlassStyle(),o.getJSONObject(k),null,false);
                break;
            default:throw new JSONException("Unknown setting "+k);
            }
        }
        if(theme!=null&&layer)apply(s,o.optJSONObject(theme),null,false);
    }
    private static JSONObject object(JsonReader in,int depth)throws JSONException,IOException{
        require(depth<10,"depth");
        JSONObject o=new JSONObject();
        in.beginObject();
        while(in.hasNext()){
            String k=in.nextName();
            require(o.length()<256,k);
            switch(in.peek()){
            case BEGIN_OBJECT:o.put(k,object(in,depth+1));break;
            case BOOLEAN:o.put(k,in.nextBoolean());break;
            case NUMBER:o.put(k,in.nextDouble());break;
            case STRING:o.put(k,in.nextString());break;
            default:throw new JSONException("Invalid Qyin value "+k);
            }
        }
        in.endObject();
        return o;
    }
    private static JSONObject parse(String text)throws JSONException{
        try(JsonReader in=new JsonReader(new StringReader(text))){
            in.setLenient(false);
            JSONObject value=object(in,0);
            require(in.peek()==JsonToken.END_DOCUMENT,"trailing input");
            return value;
        }catch(IOException|IllegalStateException|NumberFormatException e){
            throw new JSONException("Invalid Qyin JSON");
        }
    }
    public GlassRecipe(String text)throws JSONException{
        require(text!=null&&text.length()<=262144,"length");
        root=parse(text.startsWith("\uFEFF")?text.substring(1):text);
        keys(root,"schema","defaults","scenes");
        number(root.get("schema"),"schema",3,3);
        apply(new GlassStyle(),root.getJSONObject("defaults"),null,true);
        JSONObject scenes=root.getJSONObject("scenes");
        for(String key:keys(scenes)){
            JSONObject s=scenes.getJSONObject(key);
            keys(s,"defaults","groups","items");
            apply(new GlassStyle(),s.getJSONObject("defaults"),null,true);
            JSONObject groups=s.getJSONObject("groups"),items=s.getJSONObject("items");
            for(String g:keys(groups)){
                require(TYPES.contains(g),g);
                apply(new GlassStyle(),groups.getJSONObject(g),null,true);
            }
            for(String id:keys(items)){
                JSONObject item=items.getJSONObject(id);
                keys(item,"type","style");
                require(TYPES.contains(item.getString("type")),id);
                apply(new GlassStyle(),item.getJSONObject("style"),null,true);
            }
        }
    }
    public void verifyTargets(Map<String,? extends Map<String,String>> targets)throws JSONException{
        require(targets!=null&&targets.size()<=256,"targets");
        for(String scene:targets.keySet()){
            Map<String,String> table=targets.get(scene);
            require(name(scene)&&table!=null&&table.size()<=256,"targets");
            for(String id:table.keySet())
                require(name(id)&&TYPES.contains(table.get(id)),"invalid target "+scene+"."+id);
        }
        JSONObject scenes=root.getJSONObject("scenes");
        for(String scene:keys(scenes)){
            Map<String,String> t=targets.get(scene);
            require(t!=null,"unmapped "+scene);
            JSONObject s=scenes.getJSONObject(scene),items=s.getJSONObject("items");
            for(String k:keys(s.getJSONObject("groups")))require(t.containsValue(k),scene+"."+k);
            for(String id:keys(items))require(items.getJSONObject(id).getString("type").equals(t.get(id)),scene+"."+id);
        }
    }
    public GlassStyle resolve(String scene,String type,String id,boolean dark)throws JSONException{
        require(type!=null&&TYPES.contains(type),"type");
        for(String key:new String[]{scene,id})
            require(name(key),"target");
        GlassStyle s=new GlassStyle();
        String theme=dark?"dark":"light";
        apply(s,root.getJSONObject("defaults"),theme,true);
        JSONObject page=root.getJSONObject("scenes").optJSONObject(scene);
        if(page!=null){
            apply(s,page.getJSONObject("defaults"),theme,true);
            apply(s,page.getJSONObject("groups").optJSONObject(type),theme,true);
            JSONObject item=page.getJSONObject("items").optJSONObject(id);
            if(item!=null){
                require(type.equals(item.getString("type")),scene+"."+id);
                apply(s,item.getJSONObject("style"),theme,true);
            }
        }
        return s;
    }
}

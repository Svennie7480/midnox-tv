package de.midnox.emby.live;

import android.content.Context;
import java.util.*;

/** Eingebaute, optionale Sender-Pakete (an den Einstellungen zuschaltbar). */
final class Packs {
    static final String MAGENTA = "magenta", MAGENTA_ID = "pack_magenta", SRC_IP = "87.141.215.251";

    /** Name, Gruppe, Multicast-Gruppe. 232.0.20.x = HD, 232.0.10.x = SD (MagentaTV 1. Generation). */
    static final String[][] MAGENTA_LIST = {
        {"Das Erste HD", "HD", "232.0.20.35"}, {"ZDF HD", "HD", "232.0.20.234"}, {"3sat HD", "HD", "232.0.20.2"}, {"arte HD", "HD", "232.0.20.10"},
        {"ZDFneo HD", "HD", "232.0.20.236"}, {"ZDFinfo HD", "HD", "232.0.20.237"}, {"ONE HD", "HD", "232.0.20.49"}, {"KiKA HD", "HD", "232.0.20.85"},
        {"phoenix HD", "HD", "232.0.20.116"}, {"WDR HD", "HD", "232.0.20.222"}, {"NDR HD", "HD", "232.0.20.104"}, {"hr HD", "HD", "232.0.20.71"},
        {"BR Süd HD", "HD", "232.0.20.26"}, {"SWR BW HD", "HD", "232.0.20.202"}, {"SWR RP HD", "HD", "232.0.20.203"}, {"MDR Sachsen HD", "HD", "232.0.20.93"},
        {"rbb Berlin HD", "HD", "232.0.20.129"}, {"SR HD", "HD", "232.0.20.200"}, {"tagesschau24 HD", "HD", "232.0.20.205"},
        {"Das Erste", "SD", "232.0.10.35"}, {"ZDF", "SD", "232.0.10.234"}, {"3sat", "SD", "232.0.10.2"}, {"arte", "SD", "232.0.10.10"},
        {"ZDFneo", "SD", "232.0.10.236"}, {"ZDFinfo", "SD", "232.0.10.237"}, {"ONE", "SD", "232.0.10.49"}, {"KiKA", "SD", "232.0.10.85"},
        {"phoenix", "SD", "232.0.10.116"}, {"WDR", "SD", "232.0.10.222"}, {"NDR", "SD", "232.0.10.104"}, {"NDR Hamburg", "SD", "232.0.10.105"},
        {"hr", "SD", "232.0.10.71"}, {"BR Nord", "SD", "232.0.10.25"}, {"BR Süd", "SD", "232.0.10.26"}, {"SWR BW", "SD", "232.0.10.202"},
        {"SWR RP", "SD", "232.0.10.203"}, {"MDR Sachsen", "SD", "232.0.10.93"}, {"MDR Thüringen", "SD", "232.0.10.95"}, {"rbb Berlin", "SD", "232.0.10.129"},
        {"SR", "SD", "232.0.10.200"}, {"ARD alpha", "SD", "232.0.10.9"},
        {"RTL", "Privat", "232.0.10.135"}, {"ProSieben", "Privat", "232.0.10.120"}, {"ProSieben MAXX", "Privat", "232.0.10.122"},
        {"kabel eins", "Privat", "232.0.10.82"}, {"kabel eins Doku", "Privat", "232.0.11.2"}, {"sixx", "Privat", "232.0.10.157"},
        {"SUPER RTL", "Privat", "232.0.10.201"}, {"RTLZWEI", "Privat", "232.0.10.140"}, {"VOX", "Privat", "232.0.10.221"},
        {"NITRO", "Privat", "232.0.10.143"}, {"RTL+", "Privat", "232.0.10.240"}, {"n-tv", "Privat", "232.0.10.111"},
        {"SAT.1", "Privat", "232.0.10.146"}, {"SAT.1 Gold", "Privat", "232.0.10.149"}};

    /** Regionale Sender, die im Programmfuehrer (epgshare01) unter einem gemeinsamen Namen stehen. */
    static String epgId(String name) {
        String n = name.replace(" HD", "");
        if (n.startsWith("BR ")) return "BR.de";
        if (n.startsWith("SWR ") || n.equals("SR")) return "SWR/SR.de";
        if (n.startsWith("MDR ")) return "MDR.de";
        if (n.startsWith("rbb ")) return "RBB.de";
        if (n.startsWith("NDR ")) return "NDR.de";
        return "";
    }

    static List<Model.Channel> channels(Model.Source s) {
        List<Model.Channel> l = new ArrayList<>();
        for (String[] e : MAGENTA_LIST) {
            Model.Channel c = new Model.Channel();
            c.src = s.id; c.name = e[0]; c.group = "MagentaTV " + e[1];
            c.tvgId = epgId(c.name);
            c.url = "rtp://" + SRC_IP + "@" + e[2] + ":10000";
            c.id = s.id + ":" + Integer.toHexString((c.name + "|" + c.url).hashCode());
            l.add(c);
        }
        return l;
    }

    /** Abspiel-Adresse: direkt per Multicast, oder ueber einen udpxy-Proxy im Heimnetz (z. B. http://192.168.1.5:4022). */
    static String playUrl(Context c, String url) {
        String px = U.prefs(c).getString("mc_proxy", "").trim();
        if (px.isEmpty() || !url.startsWith("rtp://")) return url;
        if (!px.startsWith("http")) px = "http://" + px;
        if (px.endsWith("/")) px = px.substring(0, px.length() - 1);
        String rest = url.substring(6), src = "", grp = rest;
        int at = rest.indexOf('@'); if (at >= 0) { src = rest.substring(0, at); grp = rest.substring(at + 1); }
        return px + "/rtp/" + grp + (src.isEmpty() ? "" : "?src=" + src);
    }
}

package de.midnox.wand;

import org.eclipse.paho.client.mqttv3.IMqttDeliveryToken;
import org.eclipse.paho.client.mqttv3.MqttAsyncClient;
import org.eclipse.paho.client.mqttv3.MqttCallbackExtended;
import org.eclipse.paho.client.mqttv3.MqttConnectOptions;
import org.eclipse.paho.client.mqttv3.MqttMessage;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;

/** MQTT-Anbindung an Home Assistant (Auto-Discovery, Status senden, Befehle empfangen). */
public class MqttBridge implements MqttCallbackExtended {

    public interface Listener {
        void onCommand(String what, String value);   // "view" | "screen" | "reload"
    }

    final String host, user, pass, base;
    final int port;
    final Listener listener;
    final String node = "midnoxwand";
    MqttAsyncClient client;
    volatile boolean connected;
    volatile boolean stopped;
    volatile String status = "–";   // sichtbar in der Web-Konfig

    MqttBridge(String host, int port, String user, String pass, String base, Listener l) {
        this.host = host; this.port = port; this.user = user; this.pass = pass;
        this.base = (base == null || base.trim().isEmpty()) ? "midnox-wand" : base.trim();
        this.listener = l;
    }

    void start() {
        stopped = false;
        connected = false;
        if (host == null || host.trim().isEmpty()) { status = "Kein Broker/Host eingetragen"; return; }
        status = "verbinde … (" + host + ":" + port + ")";
        new Thread(new Runnable() { public void run() {
            final String uri = "tcp://" + host + ":" + port;
            int tries = 0;
            while (!stopped && !connected) {
                tries++;
                try {
                    if (client == null) {
                        client = new MqttAsyncClient(uri, node + "-" + (System.currentTimeMillis() % 100000), new MemoryPersistence());
                        client.setCallback(MqttBridge.this);
                    }
                    MqttConnectOptions o = new MqttConnectOptions();
                    o.setAutomaticReconnect(true);
                    o.setCleanSession(true);
                    o.setConnectionTimeout(8);
                    o.setKeepAliveInterval(30);
                    if (user != null && !user.isEmpty()) o.setUserName(user);
                    if (pass != null && !pass.isEmpty()) o.setPassword(pass.toCharArray());
                    o.setWill(base + "/availability", "offline".getBytes(), 1, true);
                    status = "verbinde … (Versuch " + tries + ")";
                    client.connect(o).waitForCompletion(9000);
                    // Erfolg -> connectComplete() setzt status/connected
                } catch (Throwable e) {
                    status = "Fehler: " + describe(e);
                    try { if (client != null) { client.close(); } } catch (Throwable ignored) {}
                    client = null;
                    if (stopped) break;
                    try { Thread.sleep(5000); } catch (Exception ignored) {}
                }
            }
        }}).start();
    }

    void stop() {
        stopped = true;
        connected = false;
        status = "aus";
        try { if (client != null) { pub("availability", "offline", true); client.disconnect(); client.close(); } }
        catch (Throwable ignored) {}
        client = null;
    }

    static String describe(Throwable e) {
        StringBuilder sb = new StringBuilder();
        String m = e.getMessage();
        sb.append(m != null ? m : e.getClass().getSimpleName());
        Throwable c = e.getCause();
        if (c != null && c.getMessage() != null) sb.append(" – ").append(c.getMessage());
        String s = sb.toString();
        if (s.length() > 160) s = s.substring(0, 160);
        return s;
    }

    void pub(String suffix, String payload, boolean retain) {
        try {
            if (client == null || !connected) return;
            MqttMessage m = new MqttMessage(payload.getBytes("UTF-8"));
            m.setQos(1); m.setRetained(retain);
            client.publish(base + "/" + suffix, m);
        } catch (Exception ignored) {}
    }

    public boolean isConnected() { return connected; }

    // ---- Callbacks ----
    @Override public void connectComplete(boolean reconnect, String serverURI) {
        connected = true;
        status = reconnect ? "verbunden (reconnect)" : "verbunden ✓";
        try {
            pub("availability", "online", true);
            publishDiscovery();
            client.subscribe(base + "/cmd/#", 1);
        } catch (Exception ignored) {}
    }

    @Override public void connectionLost(Throwable cause) {
        connected = false;
        status = "Verbindung verloren" + (cause != null && cause.getMessage() != null ? ": " + cause.getMessage() : "") + " – reconnect …";
    }

    @Override public void messageArrived(String topic, MqttMessage message) {
        if (listener == null) return;
        String payload = new String(message.getPayload());
        if (topic.equals(base + "/cmd/view")) listener.onCommand("view", payload);
        else if (topic.equals(base + "/cmd/screen")) listener.onCommand("screen", payload);
        else if (topic.equals(base + "/cmd/reload")) listener.onCommand("reload", payload);
        else if (topic.equals(base + "/cmd/notify")) listener.onCommand("notify", payload);
    }

    @Override public void deliveryComplete(IMqttDeliveryToken token) {}

    // ---- Home-Assistant Auto-Discovery ----
    String dev() {
        return "\"dev\":{\"identifiers\":[\"" + node + "\"],\"name\":\"midnox Wand\",\"manufacturer\":\"midnox\",\"model\":\"Wandpanel\"}";
    }
    void disc(String component, String obj, String body) {
        pubTopic("homeassistant/" + component + "/" + node + "/" + obj + "/config",
                "{" + body + ",\"avty_t\":\"" + base + "/availability\"," + dev() + "}", true);
    }
    void pubTopic(String topic, String payload, boolean retain) {
        try {
            if (client == null) return;
            MqttMessage m = new MqttMessage(payload.getBytes("UTF-8"));
            m.setQos(1); m.setRetained(retain);
            client.publish(topic, m);
        } catch (Exception ignored) {}
    }

    void publishDiscovery() {
        disc("binary_sensor", "motion",
            "\"name\":\"Bewegung\",\"uniq_id\":\"" + node + "_motion\",\"stat_t\":\"" + base + "/motion\",\"pl_on\":\"ON\",\"pl_off\":\"OFF\",\"dev_cla\":\"motion\"");
        disc("sensor", "battery",
            "\"name\":\"Akku\",\"uniq_id\":\"" + node + "_battery\",\"stat_t\":\"" + base + "/battery\",\"unit_of_meas\":\"%\",\"dev_cla\":\"battery\"");
        disc("sensor", "illuminance",
            "\"name\":\"Helligkeit\",\"uniq_id\":\"" + node + "_illuminance\",\"stat_t\":\"" + base + "/illuminance\",\"unit_of_meas\":\"lx\",\"dev_cla\":\"illuminance\"");
        disc("sensor", "motiondir",
            "\"name\":\"Bewegungsrichtung\",\"uniq_id\":\"" + node + "_motiondir\",\"stat_t\":\"" + base + "/motion_dir\"");
        disc("switch", "screen",
            "\"name\":\"Bildschirm\",\"uniq_id\":\"" + node + "_screen\",\"cmd_t\":\"" + base + "/cmd/screen\",\"stat_t\":\"" + base + "/screen\",\"pl_on\":\"ON\",\"pl_off\":\"OFF\"");
        disc("button", "reload",
            "\"name\":\"Neu laden\",\"uniq_id\":\"" + node + "_reload\",\"cmd_t\":\"" + base + "/cmd/reload\"");
        disc("select", "view",
            "\"name\":\"Ansicht\",\"uniq_id\":\"" + node + "_view\",\"cmd_t\":\"" + base + "/cmd/view\",\"stat_t\":\"" + base + "/view\","
            + "\"options\":[\"Home\",\"NZB\",\"Media\",\"Deezer\",\"Kamera\",\"Kamera 1\",\"Kamera 2\",\"Kamera 3\",\"Kamera 4\"]");
    }
}

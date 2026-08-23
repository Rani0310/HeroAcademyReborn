import org.w3c.dom.*;
import javax.xml.parsers.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;

/**
 * Data model + parsers for the .puppet / .puppetanim XML formats.
 *
 * .puppet      -> character definition: attachments (sprites), parts (slots bound
 *                 to bones), and a table of animation states.
 * .puppetanim  -> one clip: per-bone keyframe tracks of (rotation, translation, scale).
 */
public final class PuppetFormat {

    // ---------------------------------------------------------------- model

    public static final class Attachment {
        public String name;
        public String texturePath;
        public double rotation, tx, ty;
    }

    public static final class Replacement {
        public String category;   // "armor" | "weapon" | "trinket"
        public String attachment;
    }

    public static final class Part {
        public String type;               // Torso, Head, MainHand...
        public String bone;               // BoneRobeTop, BoneHead...
        public String defaultAttachment;
        public final List<Replacement> replacements = new ArrayList<>();

        /** Attachment to show given the set of active upgrade categories. */
        public String resolve(Set<String> activeCategories) {
            for (Replacement r : replacements) {
                if (activeCategories.contains(r.category)) return r.attachment;
            }
            return defaultAttachment;
        }
    }

    public static final class Tag {
        public double time;
        public String type;        // OverrideAttachment | PlaySound | Attack | SpawnEffectGroup
        public String part;
        public String attachment;
        public String bone;
        public String filename;
        public final List<Replacement> replacements = new ArrayList<>();

        public String resolve(Set<String> activeCategories) {
            for (Replacement r : replacements) {
                if (activeCategories.contains(r.category)) return r.attachment;
            }
            return attachment;
        }
    }

    public static final class AnimRef {
        public String type;        // Idle, Attack, KnockedOut...
        public String name;        // Civ/Dwarf/Annihilator/Idle01
        public final List<Tag> tags = new ArrayList<>();
    }

    public static final class Puppet {
        public double sizeX = 100, sizeY = 120;
        public double cornerOffsetX = -50, cornerOffsetY = 0;
        public final Map<String, Attachment> attachments = new LinkedHashMap<>();
        public final List<Part> parts = new ArrayList<>();   // file order == draw order
        public final List<AnimRef> anims = new ArrayList<>();

        public AnimRef anim(String type) {
            for (AnimRef a : anims) if (a.type.equals(type)) return a;
            return null;
        }

        /** Every upgrade category mentioned anywhere in the file. */
        public Set<String> categories() {
            Set<String> out = new LinkedHashSet<>();
            for (Part p : parts) for (Replacement r : p.replacements) out.add(r.category);
            return out;
        }
    }

    /** One keyframe of one bone. Values are as authored: +Y up, degrees, CCW. */
    public static final class Key {
        public double time, rot, tx, ty, sx = 1, sy = 1;
    }

    public static final class Clip {
        public String name;
        public final Map<String, List<Key>> tracks = new LinkedHashMap<>();
        public double duration;

        public boolean has(String bone) { return tracks.containsKey(bone); }

        /** Sampled pose of one bone. Returns null if the clip has no track for it. */
        public Key sample(String bone, double t, boolean stepped) {
            List<Key> keys = tracks.get(bone);
            if (keys == null || keys.isEmpty()) return null;
            if (keys.size() == 1) return keys.get(0);
            if (t <= keys.get(0).time) return keys.get(0);
            Key last = keys.get(keys.size() - 1);
            if (t >= last.time) return last;

            int i = 0;
            while (i < keys.size() - 2 && keys.get(i + 1).time <= t) i++;
            Key a = keys.get(i), b = keys.get(i + 1);
            if (stepped) return a;

            double span = b.time - a.time;
            double f = span <= 1e-9 ? 0 : (t - a.time) / span;

            Key k = new Key();
            k.time = t;
            k.rot = lerp(a.rot, b.rot, f);
            k.tx  = lerp(a.tx,  b.tx,  f);
            k.ty  = lerp(a.ty,  b.ty,  f);
            k.sx  = lerp(a.sx,  b.sx,  f);
            k.sy  = lerp(a.sy,  b.sy,  f);
            return k;
        }

        private static double lerp(double a, double b, double f) { return a + (b - a) * f; }
    }

    // --------------------------------------------------------------- parsing

    /**
     * Reads XML tolerantly: some exported files in the wild are missing the
     * opening tag or an XML declaration, so we patch obvious damage rather
     * than failing outright.
     */
    private static Document readXml(Path file, String expectedRoot) throws Exception {
        String text = new String(Files.readAllBytes(file), StandardCharsets.UTF_8).trim();

        // Missing leading '<' on the root element (a common copy/paste casualty).
        if (!text.startsWith("<") && text.startsWith(expectedRoot)) text = "<" + text;

        // Missing root element entirely -> wrap it.
        if (!text.contains("<" + expectedRoot)) {
            text = "<" + expectedRoot + ">" + text + "</" + expectedRoot + ">";
        }

        DocumentBuilderFactory f = DocumentBuilderFactory.newInstance();
        f.setNamespaceAware(false);
        // Local files only: no DTD or entity resolution.
        f.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
        DocumentBuilder b = f.newDocumentBuilder();
        b.setErrorHandler(null);
        return b.parse(new ByteArrayInputStream(text.getBytes(StandardCharsets.UTF_8)));
    }

    public static Puppet loadPuppet(Path file) throws Exception {
        Document doc = readXml(file, "puppet");
        Element root = doc.getDocumentElement();
        Puppet p = new Puppet();

        p.sizeX         = childDouble(root, "SizeX", p.sizeX);
        p.sizeY         = childDouble(root, "SizeY", p.sizeY);
        p.cornerOffsetX = childDouble(root, "CornerOffsetX", p.cornerOffsetX);
        p.cornerOffsetY = childDouble(root, "CornerOffsetY", p.cornerOffsetY);

        for (Element e : elements(root.getElementsByTagName("Attachment"))) {
            Attachment a = new Attachment();
            a.name        = e.getAttribute("name");
            a.texturePath = e.getAttribute("textureName");
            a.rotation    = attr(e, "rotation", 0);
            a.tx          = attr(e, "translationX", 0);
            a.ty          = attr(e, "translationY", 0);
            p.attachments.put(a.name, a);
        }

        // Direct children only, so document order is preserved as draw order.
        for (Element e : childElements(root, "Part")) {
            Part part = new Part();
            part.type              = e.getAttribute("type");
            part.bone              = e.getAttribute("bone");
            part.defaultAttachment = e.getAttribute("defaultAttachment");
            for (Element r : childElements(e, "Replacement")) {
                part.replacements.add(replacement(r));
            }
            p.parts.add(part);
        }

        for (Element e : childElements(root, "Anim")) {
            AnimRef a = new AnimRef();
            a.type = e.getAttribute("type");
            a.name = e.getAttribute("name");
            for (Element t : childElements(e, "Tag")) {
                Tag tag = new Tag();
                tag.time       = attr(t, "Time", 0);
                tag.type       = t.getAttribute("Type");
                tag.part       = t.getAttribute("Part");
                tag.attachment = t.getAttribute("Attachment");
                tag.bone       = t.getAttribute("Bone");
                tag.filename   = t.getAttribute("Filename");
                for (Element r : childElements(t, "Replacement")) {
                    tag.replacements.add(replacement(r));
                }
                a.tags.add(tag);
            }
            a.tags.sort(Comparator.comparingDouble(x -> x.time));
            p.anims.add(a);
        }
        return p;
    }

    public static Clip loadClip(Path file) throws Exception {
        Document doc = readXml(file, "anim");
        Element root = doc.getDocumentElement();
        Clip c = new Clip();
        c.name = root.hasAttribute("name") ? root.getAttribute("name")
                                           : stripExtension(file.getFileName().toString());

        for (Element node : childElements(root, "node")) {
            String bone = node.getAttribute("name");
            List<Key> keys = new ArrayList<>();
            for (Element f : childElements(node, "frame")) {
                Key k = new Key();
                k.time = attr(f, "time", 0);
                k.rot  = attr(f, "rotation", 0);
                k.tx   = attr(f, "translationX", 0);
                k.ty   = attr(f, "translationY", 0);
                k.sx   = attr(f, "scaleX", 1);
                k.sy   = attr(f, "scaleY", 1);
                keys.add(k);
            }
            keys.sort(Comparator.comparingDouble(k -> k.time));
            if (!keys.isEmpty()) {
                c.tracks.put(bone, keys);
                c.duration = Math.max(c.duration, keys.get(keys.size() - 1).time);
            }
        }
        return c;
    }

    private static Replacement replacement(Element e) {
        Replacement r = new Replacement();
        r.category   = e.getAttribute("category");
        r.attachment = e.getAttribute("attachment");
        return r;
    }

    // ------------------------------------------------------------- DOM utils

    private static List<Element> elements(NodeList list) {
        List<Element> out = new ArrayList<>();
        for (int i = 0; i < list.getLength(); i++) {
            Node n = list.item(i);
            if (n instanceof Element) out.add((Element) n);
        }
        return out;
    }

    private static List<Element> childElements(Element parent, String tag) {
        List<Element> out = new ArrayList<>();
        NodeList kids = parent.getChildNodes();
        for (int i = 0; i < kids.getLength(); i++) {
            Node n = kids.item(i);
            if (n instanceof Element && n.getNodeName().equals(tag)) out.add((Element) n);
        }
        return out;
    }

    private static double attr(Element e, String name, double fallback) {
        String v = e.getAttribute(name);
        if (v == null || v.isEmpty()) return fallback;
        try { return Double.parseDouble(v.trim()); }
        catch (NumberFormatException ex) { return fallback; }
    }

    private static double childDouble(Element root, String tag, double fallback) {
        for (Element e : childElements(root, tag)) {
            try { return Double.parseDouble(e.getTextContent().trim()); }
            catch (Exception ignored) { }
        }
        return fallback;
    }

    public static String stripExtension(String name) {
        int i = name.lastIndexOf('.');
        return i < 0 ? name : name.substring(0, i);
    }

    private PuppetFormat() { }
}

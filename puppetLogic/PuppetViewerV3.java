import javax.imageio.ImageIO;
import javax.swing.*;
import javax.swing.event.ChangeEvent;
import java.awt.*;
import java.awt.event.*;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.file.*;
import java.util.*;
import java.util.List;
import java.util.stream.Collectors;

/**
 * A scratch viewer for the .puppet / .puppetanim format.
 *
 * Purpose: confirm the transform conventions (pivot, Y direction, offset order,
 * whether bone transforms are flat or hierarchical) against real textures,
 * before committing the importer to an engine.
 *
 *   javac *.java
 *   java PuppetViewer <assetRoot> [file.puppet]
 *
 * assetRoot is the folder that texture paths like
 * "Civ/Dwarf/Annihilator/Textures/Foo.png" are relative to.
 */
public class PuppetViewerV3 extends JFrame {

    private Path assetRoot;
    private PuppetFormat.Puppet puppet;
    private PuppetFormat.Clip clip;
    private PuppetFormat.AnimRef currentAnim;

    private final Map<String, BufferedImage> textureCache = new HashMap<>();
    private Map<String, Path> textureIndex;          // lowercase filename -> path
    private final Set<String> missingTextures = new TreeSet<>();

    // Texture sets: every sprite ships as Foo.png and Foo-hd.png.
    private boolean useHd = false;
    private double  hdRatio = 0;      // measured HD:SD size ratio, 0 = unknown
    private int     hdMissing = 0;    // attachments with no -hd counterpart

    // --- render options (the things we're here to determine empirically) ---
    private boolean flipY           = true;   // data is +Y up, screen is +Y down
    private boolean negateRotation  = true;   // data is CCW, screen rotation is CW
    private boolean negateAttRot    = true;   // same question for attachment rotation
    private String  focusPart       = null;   // when set, draw only this part
    private boolean pivotCenter     = true;   // sprite origin at centre vs top-left
    private boolean offsetAfterRot  = true;   // attachment offset in bone-local space
    private boolean stepped         = false;  // linear vs step interpolation
    private boolean showBones       = false;
    private boolean showBounds      = true;
    private boolean applyRoot       = true;   // honour the BoneRoot track as a global transform

    // Bone translations are in puppet units; sprites are drawn in texture pixels.
    // These two reconcile the spaces. They are inverses of each other in effect,
    // differing only in the character's final size against the footprint box.
    private double unitScale   = 1.0;   // puppet units -> pixels (scales positions)
    private double spriteScale = 1.0;   // texture pixels -> puppet units (scales art)

    private final Set<String> activeCategories = new LinkedHashSet<>();

    private double time = 0, zoom = 3.0, speed = 1.0;
    private int panX = 0, panY = 0;
    private boolean playing = true;

    private final Canvas canvas = new Canvas();
    private final JComboBox<String> animBox = new JComboBox<>();
    private final JComboBox<String> focusBox = new JComboBox<>();
    private final JSlider timeSlider = new JSlider(0, 1000, 0);
    private final JLabel status = new JLabel(" ");
    private final JPanel categoryPanel = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 0));
    private boolean sliderIsSyncing = false;
    private String focusInfo = null;

    public PuppetViewerV3(Path assetRoot, Path puppetFile) {
        super("Puppet Viewer");
        this.assetRoot = assetRoot;
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setLayout(new BorderLayout());

        add(buildToolbar(), BorderLayout.NORTH);
        add(canvas, BorderLayout.CENTER);
        add(buildStatusBar(), BorderLayout.SOUTH);

        if (assetRoot != null) buildTextureIndex();
        if (puppetFile != null) openPuppet(puppetFile);

        setSize(1000, 760);
        setLocationRelativeTo(null);

        new javax.swing.Timer(16, e -> tick()).start();
    }

    // ------------------------------------------------------------------ UI

    private JComponent buildToolbar() {
        JPanel bar = new JPanel();
        bar.setLayout(new BoxLayout(bar, BoxLayout.Y_AXIS));

        JPanel row1 = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 4));
        JButton open = new JButton("Open .puppet");
        open.addActionListener(e -> chooseAndOpen());
        row1.add(open);

        row1.add(new JLabel("Anim:"));
        animBox.addActionListener(e -> {
            String sel = (String) animBox.getSelectedItem();
            if (sel != null && puppet != null) selectAnim(sel);
        });
        animBox.setPreferredSize(new Dimension(190, 26));
        row1.add(animBox);

        JToggleButton play = new JToggleButton("Pause", true);
        play.addActionListener(e -> {
            playing = !playing;
            play.setText(playing ? "Pause" : "Play");
        });
        row1.add(play);

        timeSlider.setPreferredSize(new Dimension(300, 26));
        timeSlider.addChangeListener((ChangeEvent e) -> {
            if (sliderIsSyncing || clip == null) return;
            playing = false;
            play.setText("Play");
            play.setSelected(false);
            time = clip.duration * timeSlider.getValue() / 1000.0;
            canvas.repaint();
        });
        row1.add(timeSlider);

        JSlider speedSlider = new JSlider(5, 200, 100);
        speedSlider.setPreferredSize(new Dimension(110, 26));
        speedSlider.addChangeListener(e -> speed = speedSlider.getValue() / 100.0);
        row1.add(new JLabel("Speed:"));
        row1.add(speedSlider);

        JPanel row2 = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 2));
        row2.add(toggle("Flip Y", flipY, v -> flipY = v));
        row2.add(toggle("Negate rotation", negateRotation, v -> negateRotation = v));
        row2.add(toggle("Pivot = centre", pivotCenter, v -> pivotCenter = v));
        row2.add(toggle("Offset after rotate", offsetAfterRot, v -> offsetAfterRot = v));
        row2.add(toggle("Step interp", stepped, v -> stepped = v));
        row2.add(toggle("Bones", showBones, v -> showBones = v));
        row2.add(toggle("Bounds", showBounds, v -> showBounds = v));
        row2.add(toggle("BoneRoot", applyRoot, v -> applyRoot = v));

        row2.add(new JLabel("  Unit scale:"));
        row2.add(spinner(unitScale, v -> unitScale = v));
        row2.add(new JLabel("Art scale:"));
        row2.add(spinner(spriteScale, v -> spriteScale = v));

        JPanel row3 = new JPanel(new FlowLayout(FlowLayout.LEFT, 6, 2));
        row3.add(new JLabel("Textures:"));
        JComboBox<String> texSet = new JComboBox<>(new String[]{ "SD (base)", "HD (-hd)" });
        texSet.addActionListener(e -> {
            useHd = texSet.getSelectedIndex() == 1;
            textureCache.clear();
            missingTextures.clear();
            canvas.repaint();
        });
        row3.add(texSet);

        row3.add(new JLabel("   Solo part:"));
        focusBox.setPreferredSize(new Dimension(130, 24));
        focusBox.addActionListener(e -> {
            int i = focusBox.getSelectedIndex();
            focusPart = i <= 0 ? null : (String) focusBox.getSelectedItem();
            canvas.repaint();
        });
        row3.add(focusBox);
        row3.add(toggle("Negate att. rot", negateAttRot, v -> negateAttRot = v));

        row3.add(new JLabel("   Upgrades:"));
        row3.add(categoryPanel);

        bar.add(row1);
        bar.add(row2);
        bar.add(row3);
        return bar;
    }

    private JCheckBox toggle(String label, boolean initial, java.util.function.Consumer<Boolean> sink) {
        JCheckBox cb = new JCheckBox(label, initial);
        cb.addActionListener(e -> { sink.accept(cb.isSelected()); canvas.repaint(); });
        return cb;
    }

    private JSpinner spinner(double initial, java.util.function.Consumer<Double> sink) {
        JSpinner sp = new JSpinner(new SpinnerNumberModel(initial, 0.05, 8.0, 0.05));
        sp.setPreferredSize(new Dimension(66, 24));
        sp.addChangeListener(e -> {
            sink.accept(((Number) sp.getValue()).doubleValue());
            canvas.repaint();
        });
        return sp;
    }

    private JComponent buildStatusBar() {
        status.setBorder(BorderFactory.createEmptyBorder(4, 8, 4, 8));
        status.setFont(status.getFont().deriveFont(Font.PLAIN, 11f));
        return status;
    }

    private void chooseAndOpen() {
        JFileChooser fc = new JFileChooser(assetRoot == null ? null : assetRoot.toFile());
        fc.setFileSelectionMode(JFileChooser.FILES_ONLY);
        fc.setAcceptAllFileFilterUsed(true);   // so oddly-named files stay selectable
        fc.addChoosableFileFilter(
                new javax.swing.filechooser.FileNameExtensionFilter("Puppet files (*.puppet)", "puppet"));
        if (fc.showOpenDialog(this) == JFileChooser.APPROVE_OPTION) {
            openPuppet(fc.getSelectedFile().toPath());
        }
    }

    // ------------------------------------------------------------- loading

    private void openPuppet(Path file) {
        try {
            puppet = PuppetFormat.loadPuppet(file);
            missingTextures.clear();
            textureCache.clear();

            // If we have no root yet, or the current one doesn't resolve this
            // puppet's textures, work it out from the file's own location.
            if (assetRoot == null || !resolvesTextures(assetRoot, puppet)) {
                Path derived = deriveAssetRoot(file, puppet);
                if (derived != null) assetRoot = derived;
            }
            if (assetRoot == null) {   // only possible for a path with no parent
                assetRoot = Paths.get("").toAbsolutePath();
            }
            buildTextureIndex();
            measureHdSet();

            animBox.removeAllItems();
            for (PuppetFormat.AnimRef a : puppet.anims) animBox.addItem(a.type);

            focusPart = null;
            focusBox.removeAllItems();
            focusBox.addItem("All parts");
            for (PuppetFormat.Part p : puppet.parts) focusBox.addItem(p.type);

            categoryPanel.removeAll();
            activeCategories.clear();
            for (String cat : puppet.categories()) {
                JCheckBox cb = new JCheckBox(cat, false);
                cb.addActionListener(e -> {
                    if (cb.isSelected()) activeCategories.add(cat);
                    else activeCategories.remove(cat);
                    canvas.repaint();
                });
                categoryPanel.add(cb);
            }
            categoryPanel.revalidate();

            setTitle("Puppet Viewer  \u2014  " + file.getFileName());
            if (!puppet.anims.isEmpty()) {
                animBox.setSelectedIndex(0);
                selectAnim(puppet.anims.get(0).type);
            }
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this,
                    "Could not read " + file + "\n\n" + ex,
                    "Parse error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void selectAnim(String type) {
        currentAnim = puppet.anim(type);
        if (currentAnim == null) return;
        Path clipFile = resolveClip(currentAnim.name);
        if (clipFile == null) {
            clip = null;
            status.setText("Clip not found on disk: " + currentAnim.name + ".puppetanim");
            canvas.repaint();
            return;
        }
        try {
            clip = PuppetFormat.loadClip(clipFile);
            time = 0;
        } catch (Exception ex) {
            clip = null;
            status.setText("Failed to parse " + clipFile.getFileName() + ": " + ex);
        }
        canvas.repaint();
    }

    /** The first attachment path that carries a directory prefix, e.g. "Civ/Dwarf/.../X.png". */
    private static String sampleTexturePath(PuppetFormat.Puppet p) {
        for (PuppetFormat.Attachment a : p.attachments.values()) {
            if (a.texturePath != null && a.texturePath.contains("/")) return a.texturePath;
        }
        return null;
    }

    private static boolean resolvesTextures(Path root, PuppetFormat.Puppet p) {
        String sample = sampleTexturePath(p);
        return sample != null && Files.isRegularFile(root.resolve(sample));
    }

    /**
     * Texture paths are relative to an asset root somewhere above the puppet
     * file. Walk up from the file until a directory makes those paths resolve.
     */
    private static Path deriveAssetRoot(Path puppetFile, PuppetFormat.Puppet p) {
        Path start = puppetFile.toAbsolutePath().getParent();
        String sample = sampleTexturePath(p);
        if (start == null) return Paths.get(".").toAbsolutePath();
        if (sample == null) return start;

        String firstSegment = sample.substring(0, sample.indexOf('/'));

        // Best match: the full texture path actually exists here.
        for (Path dir = start; dir != null; dir = dir.getParent()) {
            if (Files.isRegularFile(dir.resolve(sample))) return dir;
        }
        // Weaker match: the top-level asset folder exists here.
        for (Path dir = start; dir != null; dir = dir.getParent()) {
            if (Files.isDirectory(dir.resolve(firstSegment))) return dir;
        }
        return start;
    }

    /** Anim names are asset-root-relative paths without an extension. */
    private Path resolveClip(String animName) {
        if (assetRoot == null) return null;
        String[] candidates = { animName + ".puppetanim", animName + ".anim", animName };
        for (String c : candidates) {
            Path p = assetRoot.resolve(c);
            if (Files.isRegularFile(p)) return p;
        }
        // Fall back to a basename search anywhere under the root.
        String base = animName.substring(animName.lastIndexOf('/') + 1).toLowerCase();
        try (var walk = Files.walk(assetRoot, 12)) {
            return walk.filter(Files::isRegularFile)
                       .filter(p -> {
                           String n = p.getFileName().toString().toLowerCase();
                           return n.equals(base + ".puppetanim") || n.equals(base + ".anim");
                       })
                       .findFirst().orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    /** Index every image under the asset root so misdirected paths still resolve. */
    private void buildTextureIndex() {
        textureIndex = new HashMap<>();
        if (assetRoot == null) return;
        try (var walk = Files.walk(assetRoot, 12)) {
            walk.filter(Files::isRegularFile).forEach(p -> {
                String n = p.getFileName().toString().toLowerCase();
                if (n.endsWith(".png") || n.endsWith(".jpg") || n.endsWith(".tga")) {
                    textureIndex.putIfAbsent(n, p);
                }
            });
        } catch (Exception ignored) { }
    }

    /** Foo.png -> Foo-hd.png when the HD set is selected. */
    private static String hdVariant(String relPath) {
        if (relPath.toLowerCase().contains("-hd.")) return relPath;
        int dot = relPath.lastIndexOf('.');
        return dot < 0 ? relPath + "-hd" : relPath.substring(0, dot) + "-hd" + relPath.substring(dot);
    }

    /** Asset-root path, then a basename search anywhere under it. */
    private Path locate(String relPath) {
        if (relPath == null || relPath.isEmpty() || assetRoot == null) return null;
        Path direct = assetRoot.resolve(relPath);
        if (Files.isRegularFile(direct)) return direct;
        if (textureIndex == null) buildTextureIndex();
        return textureIndex.get(relPath.substring(relPath.lastIndexOf('/') + 1).toLowerCase());
    }

    /** Pixel dimensions without decoding the whole image. */
    private static Dimension dimensions(Path file) {
        try (var in = javax.imageio.ImageIO.createImageInputStream(file.toFile())) {
            var readers = javax.imageio.ImageIO.getImageReaders(in);
            if (!readers.hasNext()) return null;
            var r = readers.next();
            try {
                r.setInput(in);
                return new Dimension(r.getWidth(0), r.getHeight(0));
            } finally { r.dispose(); }
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Compare an SD/HD pair to learn the ratio between the sets, and count how
     * many attachments lack an HD counterpart.
     */
    private void measureHdSet() {
        hdRatio = 0;
        hdMissing = 0;
        if (puppet == null) return;
        for (PuppetFormat.Attachment a : puppet.attachments.values()) {
            Path sd = locate(a.texturePath);
            Path hd = locate(hdVariant(a.texturePath));
            if (hd == null) { hdMissing++; continue; }
            if (hdRatio == 0 && sd != null) {
                Dimension ds = dimensions(sd), dh = dimensions(hd);
                if (ds != null && dh != null && ds.width > 0) {
                    hdRatio = (double) dh.width / ds.width;
                }
            }
        }
    }

    private BufferedImage texture(String relPath) {
        if (relPath == null || relPath.isEmpty() || assetRoot == null) return null;
        String key = (useHd ? "hd|" : "sd|") + relPath;
        if (textureCache.containsKey(key)) return textureCache.get(key);

        Path found = useHd ? locate(hdVariant(relPath)) : null;
        if (found == null) found = locate(relPath);   // fall back to the base set

        BufferedImage img = null;
        if (found != null) {
            try { img = ImageIO.read(found.toFile()); } catch (Exception ignored) { }
        }
        if (img == null) missingTextures.add(relPath);
        textureCache.put(key, img);
        return img;
    }

    // ------------------------------------------------------------ playback

    private void tick() {
        if (playing && clip != null && clip.duration > 0) {
            time += 0.016 * speed;
            // Frame 0 and the final frame are identical in looping clips, so wrap
            // just before the end to avoid a duplicated frame at the seam.
            if (time >= clip.duration) time -= clip.duration;
            sliderIsSyncing = true;
            timeSlider.setValue((int) Math.round(1000 * time / clip.duration));
            sliderIsSyncing = false;
            canvas.repaint();
        }
    }

    // ------------------------------------------------------------ rendering

    private class Canvas extends JPanel {
        private Point dragStart;

        Canvas() {
            setBackground(new Color(0x2B2F36));
            MouseAdapter m = new MouseAdapter() {
                @Override public void mousePressed(MouseEvent e) { dragStart = e.getPoint(); }
                @Override public void mouseDragged(MouseEvent e) {
                    if (dragStart == null) return;
                    panX += e.getX() - dragStart.x;
                    panY += e.getY() - dragStart.y;
                    dragStart = e.getPoint();
                    repaint();
                }
                @Override public void mouseWheelMoved(MouseWheelEvent e) {
                    zoom = Math.max(0.5, Math.min(12, zoom * (e.getWheelRotation() < 0 ? 1.1 : 0.9)));
                    repaint();
                }
            };
            addMouseListener(m);
            addMouseMotionListener(m);
            addMouseWheelListener(m);
        }

        @Override protected void paintComponent(Graphics g) {
            super.paintComponent(g);
            if (puppet == null) {
                drawHint((Graphics2D) g, "Open a .puppet file to begin");
                return;
            }
            if (assetRoot == null) {
                drawHint((Graphics2D) g, "No asset root set \u2014 open a .puppet file, "
                        + "or pass the asset folder as an argument");
                return;
            }
            Graphics2D g2 = (Graphics2D) g.create();
            g2.setRenderingHint(RenderingHints.KEY_INTERPOLATION,
                                RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING,
                                RenderingHints.VALUE_ANTIALIAS_ON);

            // Puppet origin: bottom-centre of the footprint, per CornerOffset/Size.
            double ox = getWidth() / 2.0 + panX;
            double oy = getHeight() / 2.0 + puppet.sizeY * 0.5 * zoom + panY;

            if (showBounds) drawFootprint(g2, ox, oy);

            Map<String, String> overrides = activeOverrides();
            List<String> missingBones = new ArrayList<>();
            int drawn = 0;

            PuppetFormat.Key rootKey = (applyRoot && clip != null)
                    ? clip.sample("BoneRoot", time, stepped) : null;
            focusInfo = null;

            for (PuppetFormat.Part part : puppet.parts) {
                if (focusPart != null && !focusPart.equals(part.type)) continue;
                String attName = overrides.containsKey(part.type)
                        ? overrides.get(part.type)
                        : part.resolve(activeCategories);
                PuppetFormat.Attachment att = puppet.attachments.get(attName);
                if (att == null) continue;

                PuppetFormat.Key k = clip == null ? null : clip.sample(part.bone, time, stepped);
                if (k == null) {
                    if (clip != null && !clip.has(part.bone)) missingBones.add(part.bone);
                    k = new PuppetFormat.Key();   // identity fallback
                }
                // scale 0 is how this format hides a part
                if (Math.abs(k.sx) < 1e-3 || Math.abs(k.sy) < 1e-3) continue;

                BufferedImage img = texture(att.texturePath);
                if (img == null) continue;

                AffineTransform at = transformFor(k, rootKey, att, img, ox, oy);
                g2.drawImage(img, at, null);
                drawn++;

                if (focusPart != null) {
                    g2.setColor(new Color(0x5A, 0xC8, 0xFA, 200));
                    g2.draw(at.createTransformedShape(
                            new Rectangle(0, 0, img.getWidth(), img.getHeight())));
                    focusInfo = String.format(
                            "%s  bone=%s  bonePos=(%.2f, %.2f) rot=%.2f  attOff=(%.2f, %.2f)  tex=%dx%d",
                            part.type, part.bone, k.tx, k.ty, k.rot,
                            att.tx, att.ty, img.getWidth(), img.getHeight());
                }

                if (showBones) drawBoneMarker(g2, k, part.bone, ox, oy);
            }

            g2.dispose();
            updateStatus(drawn, missingBones);
        }

        /** Root transform, then bone, then attachment offset, then pivot. */
        private AffineTransform transformFor(PuppetFormat.Key k, PuppetFormat.Key root,
                                             PuppetFormat.Attachment att,
                                             BufferedImage img, double ox, double oy) {
            AffineTransform at = new AffineTransform();
            at.translate(ox, oy);
            at.scale(zoom, zoom);

            double sy = flipY ? -1 : 1;
            double boneRot = Math.toRadians(negateRotation ? -k.rot : k.rot);
            double attRot  = Math.toRadians(negateAttRot ? -att.rotation : att.rotation);

            // Some clips carry a scale on BoneRoot (BeDef01 uses 2.0), which acts
            // as a global multiplier on the whole puppet.
            if (root != null) {
                at.translate(root.tx * unitScale, root.ty * sy * unitScale);
                at.rotate(Math.toRadians(negateRotation ? -root.rot : root.rot));
                at.scale(root.sx, root.sy);
            }

            if (offsetAfterRot) {
                // Offset expressed in the bone's rotated local frame.
                at.translate(k.tx * unitScale, k.ty * sy * unitScale);
                at.rotate(boneRot);
                at.scale(k.sx, k.sy);
                at.translate(att.tx * unitScale, att.ty * sy * unitScale);
                at.rotate(attRot);
            } else {
                // Offset expressed in unrotated puppet space.
                at.translate((k.tx + att.tx) * unitScale, (k.ty + att.ty) * sy * unitScale);
                at.rotate(boneRot + attRot);
                at.scale(k.sx, k.sy);
            }

            at.scale(spriteScale, spriteScale);
            if (pivotCenter) at.translate(-img.getWidth() / 2.0, -img.getHeight() / 2.0);
            return at;
        }

        private void drawBoneMarker(Graphics2D g2, PuppetFormat.Key k, String bone,
                                    double ox, double oy) {
            double x = ox + k.tx * unitScale * zoom;
            double y = oy + (flipY ? -k.ty : k.ty) * unitScale * zoom;
            g2.setColor(new Color(0xFF, 0x9E, 0x3D, 220));
            g2.drawLine((int) x - 4, (int) y, (int) x + 4, (int) y);
            g2.drawLine((int) x, (int) y - 4, (int) x, (int) y + 4);
            g2.setFont(g2.getFont().deriveFont(9f));
            g2.drawString(bone, (int) x + 6, (int) y - 2);
        }

        private void drawFootprint(Graphics2D g2, double ox, double oy) {
            g2.setColor(new Color(0xFF, 0xFF, 0xFF, 40));
            int w = (int) (puppet.sizeX * zoom);
            int h = (int) (puppet.sizeY * zoom);
            int x = (int) (ox + puppet.cornerOffsetX * zoom);
            int y = (int) (oy - (puppet.cornerOffsetY + puppet.sizeY) * zoom);
            g2.drawRect(x, y, w, h);
            g2.setColor(new Color(0x6C, 0xC6, 0x8E, 120));
            g2.drawLine((int) ox - 30, (int) oy, (int) ox + 30, (int) oy);   // ground
        }

        private void drawHint(Graphics2D g2, String text) {
            g2.setColor(new Color(0x99, 0x9F, 0xA8));
            g2.drawString(text, 24, 34);
        }
    }

    /** OverrideAttachment tags whose time has already passed; later tags win. */
    private Map<String, String> activeOverrides() {
        Map<String, String> out = new HashMap<>();
        if (currentAnim == null) return out;
        for (PuppetFormat.Tag t : currentAnim.tags) {
            if (!"OverrideAttachment".equals(t.type)) continue;
            if (t.time > time + 1e-6) continue;
            out.put(t.part, t.resolve(activeCategories));
        }
        return out;
    }

    private void updateStatus(int drawn, List<String> missingBones) {
        if (focusInfo != null) { status.setText(focusInfo); return; }
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("t=%.3f", time));
        if (clip != null) sb.append(String.format(" / %.3f  \u2022  %s  \u2022  %d bones",
                clip.duration, clip.name, clip.tracks.size()));
        sb.append("  \u2022  ").append(drawn).append(" parts drawn");
        sb.append(String.format("  \u2022  unit=%.2f art=%.2f zoom=%.2f", unitScale, spriteScale, zoom));
        sb.append("  \u2022  ").append(useHd ? "HD" : "SD");
        if (hdRatio > 0) sb.append(String.format(" (HD is %.2fx SD)", hdRatio));
        if (hdMissing > 0) sb.append("  \u2022  ").append(hdMissing).append(" without -hd");
        if (!missingBones.isEmpty()) {
            sb.append("  \u2022  no track for: ")
              .append(missingBones.stream().distinct().collect(Collectors.joining(", ")));
        }
        if (!missingTextures.isEmpty()) {
            sb.append("  \u2022  ").append(missingTextures.size()).append(" textures missing");
        }
        status.setText(sb.toString());
    }

    // ---------------------------------------------------------------- main

    public static void main(String[] args) {
        Path root = null, puppetFile = null;

        // Arguments in either order, or just one of them.
        for (String arg : args) {
            Path p = Paths.get(arg);
            if (Files.isDirectory(p)) root = p;
            else if (Files.isRegularFile(p)) puppetFile = p;
            else System.err.println("Ignoring, not found on disk: " + arg);
        }

        if (root == null && puppetFile == null) {
            JFileChooser fc = new JFileChooser();
            fc.setDialogTitle("Select a .puppet file (or an asset folder)");
            // FILES_AND_DIRECTORIES, so a .puppet file is selectable here. The
            // asset root is derived from the file's location afterwards.
            fc.setFileSelectionMode(JFileChooser.FILES_AND_DIRECTORIES);
            fc.setAcceptAllFileFilterUsed(true);
            fc.addChoosableFileFilter(
                    new javax.swing.filechooser.FileNameExtensionFilter("Puppet files (*.puppet)", "puppet"));
            if (fc.showOpenDialog(null) != JFileChooser.APPROVE_OPTION) return;

            Path chosen = fc.getSelectedFile().toPath();
            if (Files.isDirectory(chosen)) root = chosen;
            else puppetFile = chosen;
        }

        final Path fRoot = root, fPuppet = puppetFile;
        SwingUtilities.invokeLater(() -> {
            try { UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName()); }
            catch (Exception ignored) { }
            new PuppetViewerV3(fRoot, fPuppet).setVisible(true);
        });
    }
}

import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { CopyPlus, Palette, Trash2 } from 'lucide-react-native';
import {
  NoteLayer,
  NotePage,
  NoteShapeObject,
  NoteStroke,
  PaperStyle,
  ShapeKind,
  StrokePoint,
  StylusPreferences,
  StylusToolType,
} from '../../types/note';
import { generateUniqueId } from '../../utils';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';

interface StylusCanvasProps {
  page: NotePage;
  prefs: StylusPreferences;
  activeShapeKind?: ShapeKind;
  zoom?: number;
  readOnly?: boolean;
  onCommitStroke: (stroke: NoteStroke) => void;
  onEraseStrokeIds: (strokeIds: string[], shapeIds: string[]) => void;
  onCommitShape: (shape: NoteShapeObject) => void;
  onTransformSelected: (params: {
    strokeIds: string[];
    shapeIds: string[];
    action: 'delete' | 'duplicate' | 'recolor' | 'move';
    color?: string;
    dx?: number;
    dy?: number;
  }) => void;
}

function getPaperPalette(style: PaperStyle, customPaper?: string, customLine?: string) {
  switch (style) {
    case 'cream':
      return { bg: customPaper || '#FDF8EC', line: customLine || '#E8DEC3' };
    case 'dark':
      return { bg: customPaper || '#182235', line: customLine || '#2A3956' };
    default:
      return { bg: customPaper || '#FFFFFF', line: customLine || '#DCE5F2' };
  }
}

function getStrokeRenderParams(stroke: NoteStroke) {
  const pts = stroke.points;
  const avgP =
    pts.length > 0
      ? pts.reduce((s, pt) => s + (pt.p ?? 0.5), 0) / pts.length
      : 0.5;
  const pFactor = 0.65 + avgP * 0.7;

  switch (stroke.tool) {
    case 'highlighter':
      return {
        width: Math.max(10, stroke.thickness * 3.4),
        opacity: Math.min(0.45, stroke.opacity * 0.42),
        cap: 'butt' as const,
      };
    case 'marker':
      return {
        width: stroke.thickness * 2.1,
        opacity: stroke.opacity * 0.88,
        cap: 'round' as const,
      };
    case 'fountain_pen':
    case 'calligraphy_pen':
      return {
        width: stroke.thickness * (1.15 * pFactor),
        opacity: stroke.opacity,
        cap: 'round' as const,
      };
    case 'hb_pencil':
    case '2b_pencil':
    case '4b_pencil':
    case '6b_pencil':
    case 'mechanical_pencil':
    case 'fine_pencil':
      return {
        width: Math.max(1.2, stroke.thickness * 0.85 * pFactor),
        opacity: Math.min(0.85, stroke.opacity * 0.78),
        cap: 'round' as const,
      };
    case 'airbrush':
    case 'watercolour_brush':
    case 'spray_brush':
      return {
        width: stroke.thickness * 2.8,
        opacity: stroke.opacity * 0.36,
        cap: 'round' as const,
      };
    case 'round_brush':
    case 'flat_brush':
    case 'acrylic_brush':
    case 'charcoal_brush':
    case 'texture_brush':
    case 'basic_brush':
      return {
        width: stroke.thickness * 2.2 * pFactor,
        opacity: stroke.opacity * 0.85,
        cap: 'round' as const,
      };
    default:
      return {
        width: stroke.thickness,
        opacity: stroke.opacity,
        cap: 'round' as const,
      };
  }
}

function pointsToSmoothPath(points: StrokePoint[], smooth = true): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.5).toFixed(1)} ${(p.y + 0.5).toFixed(1)}`;
  }
  if (!smooth || points.length === 2) {
    return points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function tryAutoRecognizeShape(
  points: StrokePoint[],
  pageId: string,
  layerId: string,
  color: string,
  thickness: number,
  opacity: number
): NoteShapeObject | null {
  if (points.length < 6) return null;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = maxX - minX;
  const h = maxY - minY;
  if (w < 18 && h < 18) return null;

  const start = points[0];
  const end = points[points.length - 1];
  const endDist = Math.hypot(end.x - start.x, end.y - start.y);
  let pathLen = 0;
  for (let i = 1; i < points.length; i++) {
    pathLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }

  // Straight line check
  if (endDist > 30 && pathLen / Math.max(1, endDist) < 1.12) {
    return {
      id: generateUniqueId('shp'),
      pageId,
      layerId,
      kind: 'line',
      x: start.x,
      y: start.y,
      width: end.x - start.x,
      height: end.y - start.y,
      strokeColor: color,
      strokeWidth: thickness,
      opacity,
    };
  }

  // Closed circle/rect check
  if (endDist < Math.max(w, h) * 0.35 && w > 24 && h > 24) {
    const aspect = w / h;
    const isCircle = aspect > 0.72 && aspect < 1.38;
    return {
      id: generateUniqueId('shp'),
      pageId,
      layerId,
      kind: isCircle ? 'ellipse' : 'rounded_rect',
      x: minX,
      y: minY,
      width: w,
      height: h,
      strokeColor: color,
      strokeWidth: thickness,
      opacity,
    };
  }

  return null;
}

export const StylusCanvas: React.FC<StylusCanvasProps> = React.memo(
  ({
    page,
    prefs,
    activeShapeKind = 'rounded_rect',
    zoom = 1,
    readOnly = false,
    onCommitStroke,
    onEraseStrokeIds,
    onCommitShape,
    onTransformSelected,
  }) => {
    const { semantic } = useTheme();
    const viewW = page.orientation === 'landscape' ? 920 : 680;
    const viewH = page.orientation === 'landscape' ? 620 : 880;
    const [canvasSize, setCanvasSize] = useState({ width: viewW, height: viewH });

    const paper = getPaperPalette(page.paperStyle, page.paperColor, page.lineColor);

    // High-frequency stroke points kept outside React state except single live preview path
    const livePointsRef = useRef<StrokePoint[]>([]);
    const liveShapeOriginRef = useRef<{ x: number; y: number } | null>(null);
    const [livePathD, setLivePathD] = useState<string>('');
    const [liveShape, setLiveShape] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
    const [lassoBox, setLassoBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
    const [selectedIds, setSelectedIds] = useState<{ strokes: string[]; shapes: string[] }>({
      strokes: [],
      shapes: [],
    });

    const layerMap = useMemo(() => {
      const m = new Map<string, NoteLayer>();
      (page.layers || []).forEach((l) => m.set(l.id, l));
      return m;
    }, [page.layers]);

    const activeLayer = layerMap.get(page.activeLayerId) || page.layers?.[0];
    const isEraser =
      prefs.tool === 'eraser_stroke' ||
      prefs.tool === 'eraser_partial' ||
      prefs.tool === 'eraser_object';
    const isShapeMode = prefs.tool === 'shape' || prefs.tool === 'line';
    const isLasso = prefs.tool === 'lasso';

    const toSvgCoords = (evt: any): StrokePoint => {
      const lx = evt.nativeEvent.locationX ?? 0;
      const ly = evt.nativeEvent.locationY ?? 0;
      const scaleX = viewW / Math.max(1, canvasSize.width);
      const scaleY = viewH / Math.max(1, canvasSize.height);
      const p = typeof evt.nativeEvent.pressure === 'number' ? evt.nativeEvent.pressure : 0.5;
      return { x: lx * scaleX, y: ly * scaleY, p };
    };

    const isRejectedTouch = (evt: any): boolean => {
      if (readOnly) return true;
      const ne = evt.nativeEvent || {};
      const pointerType = ne.pointerType;
      if (prefs.stylusOnly && pointerType && pointerType === 'touch') {
        return true;
      }
      if (prefs.palmRejection && pointerType === 'touch' && ne.radiusX && ne.radiusX > 24) {
        return true;
      }
      return false;
    };

    const eraseNearPoint = (pt: StrokePoint) => {
      const radius = Math.max(16, prefs.thickness * 4);
      const hitStrokes = page.strokes
        .filter((st) =>
          st.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= radius)
        )
        .map((st) => st.id);
      const hitShapes = page.shapes
        .filter(
          (sh) =>
            pt.x >= sh.x - 10 &&
            pt.x <= sh.x + Math.abs(sh.width) + 10 &&
            pt.y >= sh.y - 10 &&
            pt.y <= sh.y + Math.abs(sh.height) + 10
        )
        .map((sh) => sh.id);

      if (hitStrokes.length > 0 || hitShapes.length > 0) {
        onEraseStrokeIds(hitStrokes, hitShapes);
      }
    };

    const panResponder = useMemo(
      () =>
        PanResponder.create({
          onStartShouldSetPanResponder: (evt) => !isRejectedTouch(evt),
          onMoveShouldSetPanResponder: (evt) => !isRejectedTouch(evt),
          onPanResponderGrant: (evt) => {
            if (isRejectedTouch(evt)) return;
            if (activeLayer?.locked) return;
            const pt = toSvgCoords(evt);

            if (isEraser) {
              eraseNearPoint(pt);
              return;
            }
            if (isShapeMode || isLasso) {
              liveShapeOriginRef.current = { x: pt.x, y: pt.y };
              if (isLasso) setLassoBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
              else setLiveShape({ x: pt.x, y: pt.y, w: 0, h: 0 });
              return;
            }

            livePointsRef.current = [pt];
            setLivePathD(pointsToSmoothPath([pt], false));
          },
          onPanResponderMove: (evt) => {
            if (isRejectedTouch(evt) || activeLayer?.locked) return;
            const pt = toSvgCoords(evt);

            if (isEraser) {
              eraseNearPoint(pt);
              return;
            }
            if ((isShapeMode || isLasso) && liveShapeOriginRef.current) {
              const orig = liveShapeOriginRef.current;
              const box = {
                x: Math.min(orig.x, pt.x),
                y: Math.min(orig.y, pt.y),
                w: Math.abs(pt.x - orig.x),
                h: Math.abs(pt.y - orig.y),
              };
              if (isLasso) setLassoBox(box);
              else if (prefs.tool === 'line' || activeShapeKind === 'line' || activeShapeKind === 'arrow') {
                setLiveShape({ x: orig.x, y: orig.y, w: pt.x - orig.x, h: pt.y - orig.y });
              } else {
                setLiveShape(box);
              }
              return;
            }

            const pts = livePointsRef.current;
            const prev = pts[pts.length - 1];
            if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 2.2) {
              pts.push(pt);
              setLivePathD(pointsToSmoothPath(pts, prefs.smoothing));
            }
          },
          onPanResponderRelease: () => {
            if (activeLayer?.locked) return;

            if (isLasso && lassoBox) {
              const minX = lassoBox.x;
              const maxX = lassoBox.x + lassoBox.w;
              const minY = lassoBox.y;
              const maxY = lassoBox.y + lassoBox.h;
              const sIds = page.strokes
                .filter((st) =>
                  st.points.some((p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY)
                )
                .map((st) => st.id);
              const shIds = page.shapes
                .filter((sh) => sh.x >= minX && sh.x <= maxX && sh.y >= minY && sh.y <= maxY)
                .map((sh) => sh.id);
              setSelectedIds({ strokes: sIds, shapes: shIds });
              setLassoBox(null);
              liveShapeOriginRef.current = null;
              return;
            }

            if (isShapeMode && liveShape) {
              if (Math.abs(liveShape.w) > 6 || Math.abs(liveShape.h) > 6) {
                onCommitShape({
                  id: generateUniqueId('shp'),
                  pageId: page.id,
                  layerId: activeLayer?.id || 'default',
                  kind: prefs.tool === 'line' ? 'line' : activeShapeKind,
                  x: liveShape.x,
                  y: liveShape.y,
                  width: liveShape.w,
                  height: liveShape.h,
                  strokeColor: prefs.color,
                  strokeWidth: prefs.thickness,
                  opacity: prefs.opacity,
                });
              }
              setLiveShape(null);
              liveShapeOriginRef.current = null;
              return;
            }

            const committedPts = [...livePointsRef.current];
            livePointsRef.current = [];
            setLivePathD('');

            if (committedPts.length === 0) return;

            if (prefs.autoShapeRecognition) {
              const recognized = tryAutoRecognizeShape(
                committedPts,
                page.id,
                activeLayer?.id || 'default',
                prefs.color,
                prefs.thickness,
                prefs.opacity
              );
              if (recognized) {
                onCommitShape(recognized);
                return;
              }
            }

            onCommitStroke({
              id: generateUniqueId('stk'),
              pageId: page.id,
              layerId: activeLayer?.id || 'default',
              tool: prefs.tool,
              color: prefs.color,
              thickness: prefs.thickness,
              opacity: prefs.opacity,
              points: committedPts,
            });
          },
        }),
      [activeLayer, activeShapeKind, canvasSize.height, canvasSize.width, isEraser, isLasso, isShapeMode, lassoBox, liveShape, onCommitShape, onCommitStroke, onEraseStrokeIds, page.id, page.shapes, page.strokes, prefs, readOnly]
    );

    const renderPaperPattern = () => {
      const sp =
        page.paperStyle === 'wide_ruled'
          ? 38
          : page.paperStyle === 'narrow_ruled'
          ? 22
          : page.lineSpacing || 28;
      const lines: React.ReactNode[] = [];

      if (
        page.paperStyle === 'ruled' ||
        page.paperStyle === 'wide_ruled' ||
        page.paperStyle === 'narrow_ruled' ||
        page.paperStyle === 'planner'
      ) {
        for (let y = sp * 2; y < viewH; y += sp) {
          lines.push(
            <Line
              key={`r_${y}`}
              x1={0}
              y1={y}
              x2={viewW}
              y2={y}
              stroke={paper.line}
              strokeWidth={1}
            />
          );
        }
        lines.push(
          <Line key="margin" x1={58} y1={0} x2={58} y2={viewH} stroke="#F4A2B0" strokeWidth={1.2} />
        );
      } else if (page.paperStyle === 'cornell') {
        lines.push(
          <Line key="c_top" x1={0} y1={72} x2={viewW} y2={72} stroke={paper.line} strokeWidth={1.5} />,
          <Line key="c_left" x1={185} y1={72} x2={185} y2={viewH - 110} stroke="#F4A2B0" strokeWidth={1.4} />,
          <Line key="c_bot" x1={0} y1={viewH - 110} x2={viewW} y2={viewH - 110} stroke={paper.line} strokeWidth={1.5} />
        );
        for (let y = 100; y < viewH - 110; y += 28) {
          lines.push(
            <Line key={`cr_${y}`} x1={0} y1={y} x2={viewW} y2={y} stroke={paper.line} strokeWidth={0.8} />
          );
        }
      } else if (
        page.paperStyle === 'grid' ||
        page.paperStyle === 'graph' ||
        page.paperStyle === 'engineering'
      ) {
        const gs = page.paperStyle === 'engineering' ? 20 : page.gridSize || 26;
        const strokeColor = page.paperStyle === 'engineering' ? '#D6EFE3' : paper.line;
        for (let x = gs; x < viewW; x += gs) {
          lines.push(
            <Line key={`gx_${x}`} x1={x} y1={0} x2={x} y2={viewH} stroke={strokeColor} strokeWidth={0.8} />
          );
        }
        for (let y = gs; y < viewH; y += gs) {
          lines.push(
            <Line key={`gy_${y}`} x1={0} y1={y} x2={viewW} y2={y} stroke={strokeColor} strokeWidth={0.8} />
          );
        }
      } else if (page.paperStyle === 'dotted') {
        const ds = 28;
        for (let x = ds; x < viewW; x += ds) {
          for (let y = ds; y < viewH; y += ds) {
            lines.push(<Circle key={`dt_${x}_${y}`} cx={x} cy={y} r={1.3} fill={paper.line} />);
          }
        }
      } else if (page.paperStyle === 'music_staff') {
        for (let block = 60; block < viewH - 60; block += 105) {
          for (let i = 0; i < 5; i++) {
            const y = block + i * 10;
            lines.push(
              <Line key={`ms_${block}_${i}`} x1={32} y1={y} x2={viewW - 32} y2={y} stroke={paper.line} strokeWidth={1} />
            );
          }
        }
      }

      return lines;
    };

    const renderShapeElement = (sh: NoteShapeObject, isPreview = false) => {
      const sel = !isPreview && selectedIds.shapes.includes(sh.id);
      const strokeColor = sel ? semantic.primary : sh.strokeColor;
      const strokeW = sel ? sh.strokeWidth + 1.5 : sh.strokeWidth;

      switch (sh.kind) {
        case 'line':
          return (
            <Line
              key={sh.id}
              x1={sh.x}
              y1={sh.y}
              x2={sh.x + sh.width}
              y2={sh.y + sh.height}
              stroke={strokeColor}
              strokeWidth={strokeW}
              strokeOpacity={sh.opacity}
              strokeLinecap="round"
            />
          );
        case 'arrow': {
          const x2 = sh.x + sh.width;
          const y2 = sh.y + sh.height;
          const ang = Math.atan2(sh.height, sh.width);
          const head = 12;
          const ax = x2 - head * Math.cos(ang - 0.5);
          const ay = y2 - head * Math.sin(ang - 0.5);
          const bx = x2 - head * Math.cos(ang + 0.5);
          const by = y2 - head * Math.sin(ang + 0.5);
          return (
            <Path
              key={sh.id}
              d={`M ${sh.x} ${sh.y} L ${x2} ${y2} M ${ax} ${ay} L ${x2} ${y2} L ${bx} ${by}`}
              stroke={strokeColor}
              strokeWidth={strokeW}
              strokeOpacity={sh.opacity}
              fill="none"
              strokeLinecap="round"
            />
          );
        }
        case 'circle':
        case 'ellipse':
          return (
            <Ellipse
              key={sh.id}
              cx={sh.x + sh.width / 2}
              cy={sh.y + sh.height / 2}
              rx={Math.max(4, Math.abs(sh.width) / 2)}
              ry={Math.max(4, Math.abs(sh.height) / 2)}
              stroke={strokeColor}
              strokeWidth={strokeW}
              strokeOpacity={sh.opacity}
              fill={sh.fillColor || 'none'}
            />
          );
        case 'triangle': {
          const p1 = `${sh.x + sh.width / 2},${sh.y}`;
          const p2 = `${sh.x + sh.width},${sh.y + sh.height}`;
          const p3 = `${sh.x},${sh.y + sh.height}`;
          return (
            <Polygon
              key={sh.id}
              points={`${p1} ${p2} ${p3}`}
              stroke={strokeColor}
              strokeWidth={strokeW}
              strokeOpacity={sh.opacity}
              fill={sh.fillColor || 'none'}
            />
          );
        }
        case 'flowchart_decision': {
          const cx = sh.x + sh.width / 2;
          const cy = sh.y + sh.height / 2;
          return (
            <Polygon
              key={sh.id}
              points={`${cx},${sh.y} ${sh.x + sh.width},${cy} ${cx},${sh.y + sh.height} ${sh.x},${cy}`}
              stroke={strokeColor}
              strokeWidth={strokeW}
              strokeOpacity={sh.opacity}
              fill={sh.fillColor || 'rgba(99,91,219,0.08)'}
            />
          );
        }
        case 'sticky':
          return (
            <React.Fragment key={sh.id}>
              <Rect
                x={sh.x}
                y={sh.y}
                width={Math.max(80, sh.width)}
                height={Math.max(60, sh.height)}
                rx={10}
                fill={sh.fillColor || '#FEF3C7'}
                stroke="#F5B942"
                strokeWidth={1.5}
              />
              {!!sh.label && (
                <SvgText
                  x={sh.x + 12}
                  y={sh.y + 24}
                  fontSize={13}
                  fill="#172033"
                  fontWeight="600"
                >
                  {sh.label}
                </SvgText>
              )}
            </React.Fragment>
          );
        default:
          return (
            <Rect
              key={sh.id}
              x={sh.x}
              y={sh.y}
              width={Math.max(6, Math.abs(sh.width))}
              height={Math.max(6, Math.abs(sh.height))}
              rx={sh.kind === 'rounded_rect' || sh.kind === 'flowchart_process' ? 10 : 0}
              stroke={strokeColor}
              strokeWidth={strokeW}
              strokeOpacity={sh.opacity}
              fill={sh.fillColor || 'none'}
            />
          );
      }
    };

    const hasSelection = selectedIds.strokes.length > 0 || selectedIds.shapes.length > 0;

    return (
      <View style={styles.outerWrap}>
        {hasSelection && !readOnly && (
          <View
            style={[
              styles.lassoBar,
              { backgroundColor: semantic.surface, borderColor: semantic.border },
            ]}
          >
            <Text style={[styles.lassoInfo, { color: semantic.textPrimary }]}>
              {selectedIds.strokes.length + selectedIds.shapes.length} selected
            </Text>
            <Pressable
              onPress={() => {
                onTransformSelected({
                  strokeIds: selectedIds.strokes,
                  shapeIds: selectedIds.shapes,
                  action: 'duplicate',
                });
                setSelectedIds({ strokes: [], shapes: [] });
              }}
              style={[styles.lassoBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <CopyPlus size={13} color={semantic.primary} />
              <Text style={{ fontSize: 11.5, color: semantic.textPrimary }}>Duplicate</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onTransformSelected({
                  strokeIds: selectedIds.strokes,
                  shapeIds: selectedIds.shapes,
                  action: 'recolor',
                  color: prefs.color,
                });
              }}
              style={[styles.lassoBtn, { backgroundColor: semantic.surfaceSecondary }]}
            >
              <Palette size={13} color={prefs.color} />
              <Text style={{ fontSize: 11.5, color: semantic.textPrimary }}>Recolor</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onTransformSelected({
                  strokeIds: selectedIds.strokes,
                  shapeIds: selectedIds.shapes,
                  action: 'delete',
                });
                setSelectedIds({ strokes: [], shapes: [] });
              }}
              style={[styles.lassoBtn, { backgroundColor: semantic.dangerBg }]}
            >
              <Trash2 size={13} color={semantic.danger} />
              <Text style={{ fontSize: 11.5, color: semantic.danger }}>Delete</Text>
            </Pressable>
          </View>
        )}

        <View
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            if (width > 10 && height > 10) setCanvasSize({ width, height });
          }}
          {...(readOnly ? {} : panResponder.panHandlers)}
          style={[
            styles.paperSheet,
            {
              backgroundColor: paper.bg,
              borderColor: semantic.border,
              aspectRatio: viewW / viewH,
              transform: [{ scale: zoom }],
            },
          ]}
        >
          <Svg viewBox={`0 0 ${viewW} ${viewH}`} style={StyleSheet.absoluteFill}>
            {renderPaperPattern()}

            {/* Shapes */}
            {(page.shapes || []).map((sh) => {
              const lyr = layerMap.get(sh.layerId);
              if (lyr && !lyr.visible) return null;
              return renderShapeElement(sh);
            })}

            {/* Committed Strokes */}
            {(page.strokes || []).map((st) => {
              const lyr = layerMap.get(st.layerId);
              if (lyr && !lyr.visible) return null;
              const rp = getStrokeRenderParams(st);
              const isSelected = selectedIds.strokes.includes(st.id);
              const lyrAlpha = lyr ? lyr.opacity : 1;
              return (
                <Path
                  key={st.id}
                  d={pointsToSmoothPath(st.points, true)}
                  stroke={isSelected ? semantic.primary : st.color}
                  strokeWidth={isSelected ? rp.width + 2 : rp.width}
                  strokeOpacity={rp.opacity * lyrAlpha}
                  strokeLinecap={rp.cap}
                  strokeLinejoin="round"
                  fill="none"
                />
              );
            })}

            {/* Live Active Stroke Overlay */}
            {!!livePathD && (
              <Path
                d={livePathD}
                stroke={prefs.color}
                strokeWidth={
                  getStrokeRenderParams({
                    id: 'live',
                    pageId: page.id,
                    layerId: 'l',
                    tool: prefs.tool,
                    color: prefs.color,
                    thickness: prefs.thickness,
                    opacity: prefs.opacity,
                    points: [],
                  }).width
                }
                strokeOpacity={
                  getStrokeRenderParams({
                    id: 'live',
                    pageId: page.id,
                    layerId: 'l',
                    tool: prefs.tool,
                    color: prefs.color,
                    thickness: prefs.thickness,
                    opacity: prefs.opacity,
                    points: [],
                  }).opacity
                }
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}

            {/* Live Shape Preview */}
            {liveShape &&
              renderShapeElement(
                {
                  id: 'preview',
                  pageId: page.id,
                  layerId: 'l',
                  kind: prefs.tool === 'line' ? 'line' : activeShapeKind,
                  x: liveShape.x,
                  y: liveShape.y,
                  width: liveShape.w,
                  height: liveShape.h,
                  strokeColor: prefs.color,
                  strokeWidth: prefs.thickness,
                  opacity: prefs.opacity,
                },
                true
              )}

            {/* Live Lasso Marquee */}
            {lassoBox && (
              <Rect
                x={lassoBox.x}
                y={lassoBox.y}
                width={lassoBox.w}
                height={lassoBox.h}
                stroke="#635BDB"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                fill="rgba(99, 91, 219, 0.08)"
              />
            )}
          </Svg>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  outerWrap: { width: '100%', gap: 8 },
  paperSheet: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  lassoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  lassoInfo: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 12 },
  lassoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
});

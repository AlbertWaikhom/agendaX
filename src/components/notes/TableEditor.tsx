import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Columns3, Plus, Rows3, Table2, Trash2 } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { NoteTableData } from '../../types/note';
import { ThemeTypography } from '../../theme';
import { BUILTIN_TABLE_TEMPLATES } from '../../data/noteTemplates';
import { generateUniqueId } from '../../utils';

interface TableEditorProps {
  tables: NoteTableData[];
  onChange: (next: NoteTableData[]) => void;
}

export const TableEditor: React.FC<TableEditorProps> = ({ tables, onChange }) => {
  const { semantic } = useTheme();
  const [tplBarOpen, setTplBarOpen] = useState(false);

  const insertNewTable = (templateIdx?: number) => {
    if (templateIdx !== undefined && BUILTIN_TABLE_TEMPLATES[templateIdx]) {
      const src = BUILTIN_TABLE_TEMPLATES[templateIdx].table;
      onChange([
        ...tables,
        {
          id: generateUniqueId('tbl'),
          title: src.title,
          headers: [...src.headers],
          rows: src.rows.map((r) => [...r]),
          alternatingRows: true,
          borders: true,
        },
      ]);
    } else {
      onChange([
        ...tables,
        {
          id: generateUniqueId('tbl'),
          title: 'Custom Table',
          headers: ['Column 1', 'Column 2', 'Status'],
          rows: [
            ['Item A', 'Details', 'Planned'],
            ['Item B', 'Details', 'Done'],
          ],
          alternatingRows: true,
          borders: true,
        },
      ]);
    }
    setTplBarOpen(false);
  };

  const updateHeader = (tIdx: number, cIdx: number, val: string) => {
    const next = [...tables];
    const tbl = { ...next[tIdx], headers: [...next[tIdx].headers] };
    tbl.headers[cIdx] = val;
    next[tIdx] = tbl;
    onChange(next);
  };

  const updateCell = (tIdx: number, rIdx: number, cIdx: number, val: string) => {
    const next = [...tables];
    const tbl = { ...next[tIdx], rows: next[tIdx].rows.map((r) => [...r]) };
    tbl.rows[rIdx][cIdx] = val;
    next[tIdx] = tbl;
    onChange(next);
  };

  const addRow = (tIdx: number) => {
    const next = [...tables];
    const tbl = { ...next[tIdx] };
    tbl.rows = [...tbl.rows, tbl.headers.map(() => '')];
    next[tIdx] = tbl;
    onChange(next);
  };

  const addCol = (tIdx: number) => {
    const next = [...tables];
    const tbl = { ...next[tIdx] };
    tbl.headers = [...tbl.headers, `Col ${tbl.headers.length + 1}`];
    tbl.rows = tbl.rows.map((r) => [...r, '']);
    next[tIdx] = tbl;
    onChange(next);
  };

  const deleteRow = (tIdx: number, rIdx: number) => {
    const next = [...tables];
    const tbl = { ...next[tIdx] };
    if (tbl.rows.length <= 1) return;
    tbl.rows = tbl.rows.filter((_, idx) => idx !== rIdx);
    next[tIdx] = tbl;
    onChange(next);
  };

  const deleteTable = (tIdx: number) => {
    onChange(tables.filter((_, i) => i !== tIdx));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <Table2 size={15} color={semantic.primary} />
          <Text style={[styles.title, { color: semantic.textPrimary }]}>
            Interactive Tables ({tables.length})
          </Text>
        </View>
        <View style={styles.btnGroup}>
          <Pressable
            onPress={() => setTplBarOpen((o) => !o)}
            style={[
              styles.smBtn,
              { backgroundColor: semantic.surfaceSecondary, borderColor: semantic.border },
            ]}
          >
            <Text style={[styles.smBtnTxt, { color: semantic.primary }]}>Templates</Text>
          </Pressable>
          <Pressable
            onPress={() => insertNewTable()}
            style={[styles.smBtn, { backgroundColor: semantic.primary, borderColor: semantic.primary }]}
          >
            <Plus size={13} color="#FFFFFF" />
            <Text style={[styles.smBtnTxt, { color: '#FFFFFF' }]}>Insert Table</Text>
          </Pressable>
        </View>
      </View>

      {tplBarOpen && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tplRow}>
          {BUILTIN_TABLE_TEMPLATES.map((tpl, idx) => (
            <Pressable
              key={tpl.id}
              onPress={() => insertNewTable(idx)}
              style={[
                styles.tplChip,
                { backgroundColor: semantic.taskPastel, borderColor: `${semantic.primary}35` },
              ]}
            >
              <Text style={[styles.tplTxt, { color: semantic.primary }]}>{tpl.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {tables.map((tbl, tIdx) => (
        <View
          key={tbl.id}
          style={[
            styles.tableCard,
            { backgroundColor: semantic.surface, borderColor: semantic.border },
          ]}
        >
          <View style={styles.tableHead}>
            <TextInput
              value={tbl.title || ''}
              onChangeText={(val) => {
                const next = [...tables];
                next[tIdx] = { ...tbl, title: val };
                onChange(next);
              }}
              placeholder="Table title..."
              placeholderTextColor={semantic.textMuted}
              style={[styles.tblTitleInput, { color: semantic.textPrimary }]}
            />
            <View style={styles.tblCtrl}>
              <Pressable
                onPress={() => addRow(tIdx)}
                style={[styles.microBtn, { backgroundColor: semantic.surfaceSecondary }]}
              >
                <Rows3 size={12} color={semantic.primary} />
                <Text style={{ fontSize: 11, color: semantic.primary, fontWeight: '600' }}>+Row</Text>
              </Pressable>
              <Pressable
                onPress={() => addCol(tIdx)}
                style={[styles.microBtn, { backgroundColor: semantic.surfaceSecondary }]}
              >
                <Columns3 size={12} color={semantic.secondary} />
                <Text style={{ fontSize: 11, color: semantic.secondary, fontWeight: '600' }}>+Col</Text>
              </Pressable>
              <Pressable
                onPress={() => deleteTable(tIdx)}
                style={[styles.microBtn, { backgroundColor: semantic.dangerBg }]}
              >
                <Trash2 size={12} color={semantic.danger} />
              </Pressable>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View style={[styles.gridWrap, { borderColor: semantic.border }]}>
              {/* Header Row */}
              <View
                style={[
                  styles.gridRow,
                  { backgroundColor: semantic.taskPastel, borderBottomColor: semantic.border },
                ]}
              >
                {tbl.headers.map((h, cIdx) => (
                  <TextInput
                    key={cIdx}
                    value={h}
                    onChangeText={(val) => updateHeader(tIdx, cIdx, val)}
                    style={[
                      styles.cellHead,
                      { color: semantic.textPrimary, borderRightColor: semantic.border },
                    ]}
                  />
                ))}
                <View style={{ width: 28 }} />
              </View>

              {/* Data Rows */}
              {tbl.rows.map((row, rIdx) => (
                <View
                  key={rIdx}
                  style={[
                    styles.gridRow,
                    {
                      backgroundColor:
                        tbl.alternatingRows && rIdx % 2 === 1
                          ? semantic.surfaceSecondary
                          : semantic.surface,
                      borderBottomColor: semantic.divider,
                    },
                  ]}
                >
                  {tbl.headers.map((_, cIdx) => (
                    <TextInput
                      key={cIdx}
                      value={row[cIdx] ?? ''}
                      onChangeText={(val) => updateCell(tIdx, rIdx, cIdx, val)}
                      placeholder="—"
                      placeholderTextColor={semantic.textMuted}
                      style={[
                        styles.cellInput,
                        { color: semantic.textPrimary, borderRightColor: semantic.divider },
                      ]}
                    />
                  ))}
                  <Pressable
                    onPress={() => deleteRow(tIdx, rIdx)}
                    style={styles.delRowBtn}
                  >
                    <Trash2 size={11} color={semantic.textMuted} />
                  </Pressable>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: ThemeTypography.fonts.displayBold, fontSize: 14 },
  btnGroup: { flexDirection: 'row', gap: 8 },
  smBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
  },
  smBtnTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 12 },
  tplRow: { gap: 7 },
  tplChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  tplTxt: { fontFamily: ThemeTypography.fonts.displaySemiBold, fontSize: 11.5 },
  tableCard: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  tableHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  tblTitleInput: {
    flex: 1,
    minWidth: 140,
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 14,
    paddingVertical: 2,
  },
  tblCtrl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  microBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    height: 28,
    borderRadius: 7,
  },
  gridWrap: { borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  gridRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  cellHead: {
    width: 122,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRightWidth: 1,
    fontFamily: ThemeTypography.fonts.displayBold,
    fontSize: 12.5,
  },
  cellInput: {
    width: 122,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRightWidth: 1,
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 12.5,
  },
  delRowBtn: { width: 28, alignItems: 'center', justifyContent: 'center' },
});

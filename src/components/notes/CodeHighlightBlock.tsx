import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ThemeTypography } from '../../theme';

export const SUPPORTED_CODE_LANGUAGES = [
  'typescript',
  'javascript',
  'python',
  'sql',
  'html',
  'css',
  'java',
  'json',
] as const;

const KEYWORDS = new Set([
  'import', 'export', 'from', 'const', 'let', 'var', 'function', 'async', 'await',
  'return', 'if', 'else', 'for', 'while', 'class', 'interface', 'type', 'extends',
  'implements', 'def', 'public', 'private', 'static', 'void', 'true', 'false', 'null',
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
  'CREATE', 'TABLE', 'INDEX', 'ORDER', 'BY', 'GROUP', 'JOIN', 'ON', 'AS', 'NOT',
]);

function tokenizeLine(line: string): Array<{ text: string; color: string }> {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('--')) {
    return [{ text: line, color: '#64748B' }];
  }

  const tokens: Array<{ text: string; color: string }> = [];
  const regex = /("[^"]*"|'[^']*'|`[^`]*`|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b|[^\s"']+|\s+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    const chunk = match[0];
    if (chunk.startsWith('"') || chunk.startsWith("'") || chunk.startsWith('`')) {
      tokens.push({ text: chunk, color: '#34D399' });
    } else if (/^\d/.test(chunk)) {
      tokens.push({ text: chunk, color: '#FBBF24' });
    } else if (KEYWORDS.has(chunk) || KEYWORDS.has(chunk.toUpperCase())) {
      tokens.push({ text: chunk, color: '#C084FC' });
    } else {
      tokens.push({ text: chunk, color: '#E2E8F0' });
    }
  }
  return tokens;
}

export const CodeHighlightBlock: React.FC<{ code: string; language?: string }> = ({
  code,
  language = 'typescript',
}) => {
  const lines = (code || '').split('\n');

  return (
    <View style={styles.wrap}>
      <View style={styles.topBar}>
        <View style={styles.dots}>
          <View style={[styles.dot, { backgroundColor: '#EF6575' }]} />
          <View style={[styles.dot, { backgroundColor: '#F5B942' }]} />
          <View style={[styles.dot, { backgroundColor: '#27BF91' }]} />
        </View>
        <Text style={styles.langLabel}>{language.toUpperCase()} • OFFLINE PREVIEW</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View style={styles.codeBody}>
          {lines.map((line, idx) => (
            <View key={idx} style={styles.codeLine}>
              <Text style={styles.lineNum}>{idx + 1}</Text>
              <Text style={styles.lineCode}>
                {tokenizeLine(line).map((tok, tIdx) => (
                  <Text key={tIdx} style={{ color: tok.color }}>
                    {tok.text}
                  </Text>
                ))}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 14,
    backgroundColor: '#131C2E',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#25324E',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#1B2740',
    borderBottomWidth: 1,
    borderBottomColor: '#25324E',
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  langLabel: {
    fontFamily: ThemeTypography.fonts.mono,
    fontSize: 10.5,
    color: '#9BA9C4',
  },
  codeBody: { padding: 12, gap: 3, minWidth: '100%' },
  codeLine: { flexDirection: 'row', gap: 10 },
  lineNum: {
    width: 24,
    textAlign: 'right',
    fontFamily: ThemeTypography.fonts.mono,
    fontSize: 12,
    color: '#475569',
  },
  lineCode: {
    fontFamily: ThemeTypography.fonts.mono,
    fontSize: 12.5,
    lineHeight: 19,
  },
});

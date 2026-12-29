import { tr } from '../i18n';
import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
export function DialogoFormula({
  visible,
  formula,
  onChange,
  editando,
  alCerrar,
  alInsertar,
  T,
  temaHoja,
  renderizarFormula
}) {
  if (!visible) return null;
  return <View onClick={evento => {
    if (evento.target === evento.currentTarget) alCerrar();
  }} style={{
    position: 'fixed',
    inset: 0,
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0009',
    padding: 18
  }}><View onClick={evento => evento.stopPropagation()} style={{
      width: 540,
      maxWidth: '100%',
      maxHeight: '90%',
      padding: 18,
      borderRadius: 14,
      backgroundColor: T.panel,
      borderWidth: 1,
      borderColor: T.line,
      gap: 12,
      overflow: 'auto'
    }}><Text style={{
        color: T.text,
        fontSize: 16,
        fontWeight: '800'
      }}>{editando ? tr('Editar fórmula matemática') : tr('Fórmula matemática')}</Text><Text style={{
        color: T.muted,
        fontSize: 12
      }}>{tr('Escribe LaTeX; se renderiza igual en la vista previa y en la nota.')}</Text><TextInput value={formula} onChangeText={onChange} multiline placeholder="Ej.: \\int_{a}^{b} \\frac{\\sqrt{x}}{b}\\,dx" placeholderTextColor={T.muted} style={{
        minHeight: 68,
        color: T.text,
        backgroundColor: T.panel2,
        borderWidth: 1,
        borderColor: T.line,
        borderRadius: 8,
        padding: 10,
        fontSize: 14,
        fontFamily: 'serif'
      }} /><View style={{
        gap: 6
      }}><Text style={{
          color: T.muted,
          fontSize: 12,
          fontWeight: '800',
          textTransform: 'uppercase',
          letterSpacing: 0.7
        }}>{tr('Vista previa')}</Text><View style={{
          minHeight: 76,
          maxHeight: 145,
          justifyContent: 'center',
          overflow: 'auto',
          backgroundColor: temaHoja.fondo,
          borderWidth: 1,
          borderColor: temaHoja.borde,
          borderRadius: 9,
          padding: 12
        }}><div aria-label={tr('Previsualización de la fórmula')} dangerouslySetInnerHTML={{
            __html: formula.trim() ? renderizarFormula(formula) : '<span style="color:#98a1af;font:12px Arial,sans-serif">La fórmula aparecerá aquí…</span>'
          }} style={{
            color: temaHoja.tinta,
            fontFamily: 'Cambria Math, Cambria, serif',
            fontSize: 22,
            lineHeight: 1.7,
            whiteSpace: 'normal',
            overflowWrap: 'anywhere'
          }} /></View></View><ScrollView style={{
        maxHeight: 175
      }} contentContainerStyle={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6
      }}>{['\\frac{a}{b}', '\\sqrt{x}', 'x^{n}', 'x_{i}', '\\sum_{i=1}^{n}', '\\int_{a}^{b}', '\\lim_{x\\to 0}', '\\begin{bmatrix}a & b \\\\ c & d\\end{bmatrix}', '\\alpha', '\\beta', '\\theta', '\\pi', '\\infty', '\\pm', '\\times', '\\div', '\\le', '\\ge', '\\ne', '\\approx', '\\partial', '\\nabla', '\\log', '\\sin', '\\cos', '\\forall', '\\exists', '\\cup', '\\cap'].map(plantilla => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={plantilla} onPress={() => onChange(actual => actual ? `${actual} ${plantilla}` : plantilla)} style={{
          paddingHorizontal: 9,
          paddingVertical: 7,
          borderRadius: 7,
          backgroundColor: T.panel2,
          borderWidth: 1,
          borderColor: T.line
        }}><Text style={{
            color: T.text,
            fontSize: 12,
            fontFamily: 'serif'
          }}>{plantilla}</Text></Pressable>)}</ScrollView><View style={{
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8
      }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alCerrar} style={{
          paddingHorizontal: 12,
          paddingVertical: 9,
          borderRadius: 8,
          backgroundColor: T.panel2
        }}><Text style={{
            color: T.muted,
            fontSize: 12
          }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alInsertar} style={{
          paddingHorizontal: 13,
          paddingVertical: 9,
          borderRadius: 8,
          backgroundColor: T.accent
        }}><Text style={{
            color: T.onAccent,
            fontSize: 12,
            fontWeight: '800'
          }}>{tr('Insertar fórmula')}</Text></Pressable></View></View></View>;
}

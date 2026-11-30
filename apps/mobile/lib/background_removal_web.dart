import 'dart:convert';
import 'dart:js_interop';
import 'dart:typed_data';

@JS('window.removeStatusPhotoBackground')
external JSPromise<JSString> _removeStatusPhotoBackground(JSString dataUrl);

Future<Uint8List> removePhotoBackground(
  Uint8List photoBytes, {
  required String mimeType,
}) async {
  final dataUrl = 'data:$mimeType;base64,${base64Encode(photoBytes)}'.toJS;
  final result = await _removeStatusPhotoBackground(dataUrl).toDart;
  return base64Decode(result.toDart);
}

# Chuyển mô hình Real-ESRGAN dạng ncnn (.param/.bin, trong bản phát hành realesrgan-ncnn-vulkan) sang ONNX để chạy bằng onnxruntime trên CPU.
# ncnn -> ONNX tổng quát cho các lớp của realesrgan-x4plus / animevideov3: Convolution (+LeakyReLU gộp), PReLU, Concat, Eltwise(hệ số), BinaryOp add, Interp nearest, PixelShuffle, Split
import sys, numpy as np, onnx
from onnx import helper, numpy_helper, TensorProto
par, binf, out = sys.argv[1:4]
L = [l.split() for l in open(par).read().split('\n')[2:] if l.strip()]
data = open(binf, 'rb').read(); off = 0
def take(n, dt):
    global off; a = np.frombuffer(data, dt, n, off); off += n * np.dtype(dt).itemsize; return a.astype(np.float32)
nodes, inits, name = [], [], {}; last = None
def P(rest):
    d = {}
    for p in rest:
        k, v = p.split('=', 1); d[k] = v
    return d
for l in L:
    t, nm, ni, no = l[0], l[1], int(l[2]), int(l[3]); ins, outs, prm = l[4:4+ni], l[4+ni:4+ni+no], P(l[4+ni+no:])
    tr = lambda x: name.get(x, x); o = nm
    if t == 'Input': name[outs[0]] = 'input'; continue
    if t == 'Split':
        for x in outs: name[x] = tr(ins[0])
        continue
    if t == 'Convolution':
        co, k, n = int(prm['0']), int(prm['1']), int(prm['6']); tag = np.frombuffer(data, np.uint32, 1, off)[0]; off += 4
        w = (take(n, np.float16) if tag == 0x01306B47 else take(n, np.float32)).reshape(co, n // (co * k * k), k, k); b = take(co, np.float32)
        inits += [numpy_helper.from_array(w, nm + '_w'), numpy_helper.from_array(b, nm + '_b')]
        nodes.append(helper.make_node('Conv', [tr(ins[0]), nm + '_w', nm + '_b'], [nm + ('_c' if prm.get('9') == '2' else '')], pads=[k//2]*4, kernel_shape=[k, k]))
        if prm.get('9') == '2': nodes.append(helper.make_node('LeakyRelu', [nm + '_c'], [nm], alpha=float(prm['-23310'].split(',')[1])))
    elif t == 'PReLU':
        c = int(prm['0']); inits.append(numpy_helper.from_array(take(c, np.float32).reshape(c, 1, 1), nm + '_s')); nodes.append(helper.make_node('PRelu', [tr(ins[0]), nm + '_s'], [nm]))
    elif t == 'Concat': nodes.append(helper.make_node('Concat', [tr(x) for x in ins], [nm], axis=1))
    elif t == 'Eltwise':
        c = [float(v) for v in prm['-23301'].split(',')[1:]]
        for i, cv in enumerate(c): inits.append(numpy_helper.from_array(np.array(cv, np.float32), f'{nm}_k{i}')); nodes.append(helper.make_node('Mul', [tr(ins[i]), f'{nm}_k{i}'], [f'{nm}_m{i}']))
        nodes.append(helper.make_node('Add', [f'{nm}_m0', f'{nm}_m1'], [nm]))
    elif t == 'BinaryOp': nodes.append(helper.make_node('Add', [tr(ins[0]), tr(ins[1])], [nm]))
    elif t == 'PixelShuffle': nodes.append(helper.make_node('DepthToSpace', [tr(ins[0])], [nm], blocksize=int(prm['0']), mode='CRD'))
    elif t == 'Interp':
        if prm['0'] != '1': break   # bước thu bicubic cuối: bỏ, thu bằng Lanczos ngoài mạng
        inits.append(numpy_helper.from_array(np.array([1, 1, float(prm['1']), float(prm['2'])], np.float32), nm + '_sc')); nodes.append(helper.make_node('Resize', [tr(ins[0]), '', nm + '_sc'], [nm], mode='nearest'))
    else: raise SystemExit('lớp lạ ' + t)
    name[outs[0]] = nm; last = nm
nodes.append(helper.make_node('Identity', [last], ['output']))
g = helper.make_graph(nodes, 'esr', [helper.make_tensor_value_info('input', TensorProto.FLOAT, [1, 3, None, None])], [helper.make_tensor_value_info('output', TensorProto.FLOAT, [1, 3, None, None])], inits)
m = helper.make_model(g, opset_imports=[helper.make_opsetid('', 13)]); m.ir_version = 8; onnx.checker.check_model(m); onnx.save(m, out); print('ok', off, len(data))

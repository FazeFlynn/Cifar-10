"""Inspect TFLite models by parsing the FlatBuffer schema directly (no TensorFlow needed)."""
import struct
import os

TENSOR_TYPES = {
    0: "FLOAT32", 1: "FLOAT16", 2: "INT32", 3: "UINT8",
    4: "INT64", 5: "STRING", 6: "BOOL", 7: "INT16",
    8: "COMPLEX64", 9: "INT8", 10: "FLOAT64", 11: "COMPLEX128",
    12: "UINT64", 13: "RESOURCE", 14: "VARIANT", 15: "UINT32",
    16: "UINT16", 17: "INT4", 18: "BFLOAT16",
}

def read_u32(buf, off):
    return struct.unpack_from("<I", buf, off)[0]

def read_i32(buf, off):
    return struct.unpack_from("<i", buf, off)[0]

def read_u16(buf, off):
    return struct.unpack_from("<H", buf, off)[0]

def read_string(buf, off):
    str_off = off + read_i32(buf, off)
    length = read_u32(buf, str_off)
    return buf[str_off+4:str_off+4+length].decode("utf-8")

def read_vector_offsets(buf, off):
    vec_off = off + read_i32(buf, off)
    count = read_u32(buf, vec_off)
    return [vec_off + 4 + i * 4 for i in range(count)]

def read_vector_i32(buf, off):
    vec_off = off + read_i32(buf, off)
    count = read_u32(buf, vec_off)
    return [read_i32(buf, vec_off + 4 + i * 4) for i in range(count)]

def inspect_tflite(path):
    with open(path, "rb") as f:
        buf = f.read()

    root_off = read_u32(buf, 0)
    model_table = root_off
    vtable_off = model_table - read_i32(buf, model_table)
    vtable_size = read_u16(buf, vtable_off)

    def field_off(field_idx):
        off_in_vtable = vtable_off + 4 + field_idx * 2
        if off_in_vtable >= vtable_off + vtable_size:
            return 0
        rel = read_u16(buf, off_in_vtable)
        if rel == 0:
            return 0
        return model_table + rel

    subgraphs_off = field_off(2)
    if subgraphs_off == 0:
        print("  No subgraphs found!")
        return

    subgraph_ptrs = read_vector_offsets(buf, subgraphs_off)

    for sg_idx, sg_ptr in enumerate(subgraph_ptrs):
        sg_table = sg_ptr + read_i32(buf, sg_ptr)
        sg_vtable_off = sg_table - read_i32(buf, sg_table)
        sg_vtable_size = read_u16(buf, sg_vtable_off)

        def sg_field_off(field_idx):
            off_in_vtable = sg_vtable_off + 4 + field_idx * 2
            if off_in_vtable >= sg_vtable_off + sg_vtable_size:
                return 0
            rel = read_u16(buf, off_in_vtable)
            if rel == 0:
                return 0
            return sg_table + rel

        tensors_off = sg_field_off(0)
        inputs_off = sg_field_off(1)
        outputs_off = sg_field_off(2)

        tensor_ptrs = read_vector_offsets(buf, tensors_off) if tensors_off else []
        input_indices = read_vector_i32(buf, inputs_off) if inputs_off else []
        output_indices = read_vector_i32(buf, outputs_off) if outputs_off else []

        def parse_tensor(t_ptr):
            t_table = t_ptr + read_i32(buf, t_ptr)
            t_vtable = t_table - read_i32(buf, t_table)
            t_vtable_size = read_u16(buf, t_vtable)

            def t_field(fi):
                o = t_vtable + 4 + fi * 2
                if o >= t_vtable + t_vtable_size:
                    return 0
                rel = read_u16(buf, o)
                return (t_table + rel) if rel else 0

            shape_off = t_field(0)
            shape = read_vector_i32(buf, shape_off) if shape_off else []
            type_off = t_field(1)
            dtype_id = buf[type_off] if type_off else 0
            name_off = t_field(3)
            name = read_string(buf, name_off) if name_off else "<unnamed>"
            return {"name": name, "shape": shape, "dtype": TENSOR_TYPES.get(dtype_id, f"UNKNOWN({dtype_id})")}

        tensors = [parse_tensor(p) for p in tensor_ptrs]

        print(f"  Subgraph {sg_idx}: {len(tensors)} tensors")
        for idx in input_indices:
            t = tensors[idx]
            print(f"    INPUT  [{idx}]: shape={t['shape']}, dtype={t['dtype']}, name=\"{t['name']}\"")
        for idx in output_indices:
            t = tensors[idx]
            print(f"    OUTPUT [{idx}]: shape={t['shape']}, dtype={t['dtype']}, name=\"{t['name']}\"")

model_dir = r"c:\AI Projects\Cifar10-App\assets\model"
for name in ["basic_model.tflite", "deep_model.tflite", "optimized_model.tflite"]:
    path = os.path.join(model_dir, name)
    size = os.path.getsize(path)
    print(f"\n=== {name} ({size:,} bytes) ===")
    try:
        inspect_tflite(path)
    except Exception as e:
        print(f"  ERROR: {e}")

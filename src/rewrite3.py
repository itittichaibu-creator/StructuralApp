import re

with open('utils/math.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace 1-way and 2-way slab moment calc
old_1way = '''        if (spanDir === 'x') {
          Mx_pos = (w_u * L_span * L_span) / 8;
          Mx_neg = (w_u * L_span * L_span) / 10;
        } else {
          My_pos = (w_u * L_span * L_span) / 8;
          My_neg = (w_u * L_span * L_span) / 10;
        }

        slabData[slab.id] = {
          distribution: '1-way',
          Mx_pos, Mx_neg, My_pos, My_neg, Mxy: 0, w_u, Lx: width, Ly: height
        };'''
new_1way = '''        let Mx_pos_dl = 0, Mx_neg_dl = 0, My_pos_dl = 0, My_neg_dl = 0;
        let Mx_pos_ll = 0, Mx_neg_ll = 0, My_pos_ll = 0, My_neg_ll = 0;
        
        if (spanDir === 'x') {
          Mx_pos_dl = (w_dl * L_span * L_span) / 8;
          Mx_neg_dl = (w_dl * L_span * L_span) / 10;
          Mx_pos_ll = (w_ll * L_span * L_span) / 8;
          Mx_neg_ll = (w_ll * L_span * L_span) / 10;
        } else {
          My_pos_dl = (w_dl * L_span * L_span) / 8;
          My_neg_dl = (w_dl * L_span * L_span) / 10;
          My_pos_ll = (w_ll * L_span * L_span) / 8;
          My_neg_ll = (w_ll * L_span * L_span) / 10;
        }

        slabData[slab.id] = {
          distribution: '1-way',
          Mx_pos_dl, Mx_pos_ll, Mx_neg_dl, Mx_neg_ll,
          My_pos_dl, My_pos_ll, My_neg_dl, My_neg_ll,
          w_dl, w_ll, Lx: width, Ly: height
        };'''
content = content.replace(old_1way, new_1way)

old_2way_calc = '''        const forceTriangle = w_u * (0.25 * L_short * L_short);
        const forceTrapezoid = w_u * ((0.5 * (L_long + (L_long - L_short))) * (L_short / 2));'''
new_2way_calc = '''        // Forces are distributed above. Here we just compute moments.
        // Wait, the distribution uses totalForce_dl and totalForce_ll which we already passed to addLoadToEdge.
        const forceTriangle_dl = w_dl * (0.25 * L_short * L_short);
        const forceTrapezoid_dl = w_dl * ((0.5 * (L_long + (L_long - L_short))) * (L_short / 2));'''
content = content.replace(old_2way_calc, new_2way_calc)

old_2way_dist = '''        const loadTopBottom = width >= height ? forceTrapezoid / totalForce : forceTriangle / totalForce;
        const loadLeftRight = width >= height ? forceTriangle / totalForce : forceTrapezoid / totalForce;
        
        addLoadToEdge(tl, tr, loadTopBottom);
        addLoadToEdge(tr, br, loadLeftRight);
        addLoadToEdge(br, bl, loadTopBottom);
        addLoadToEdge(bl, tl, loadLeftRight);'''
new_2way_dist = '''        // We use the dl force to find the ratio since it's the same geometry
        const loadTopBottom = width >= height ? forceTrapezoid_dl / totalForce_dl : forceTriangle_dl / totalForce_dl;
        const loadLeftRight = width >= height ? forceTriangle_dl / totalForce_dl : forceTrapezoid_dl / totalForce_dl;
        
        addLoadToEdge(tl, tr, loadTopBottom);
        addLoadToEdge(tr, br, loadLeftRight);
        addLoadToEdge(br, bl, loadTopBottom);
        addLoadToEdge(bl, tl, loadLeftRight);'''
content = content.replace(old_2way_dist, new_2way_dist)

old_2way_mom = '''        let Mx_pos = 0, My_pos = 0;
        if (width < height) {
           Mx_pos = (w_u * r_s * width * width) / 8;
           My_pos = (w_u * r_l * height * height) / 8;
        } else {
           My_pos = (w_u * r_s * height * height) / 8;
           Mx_pos = (w_u * r_l * width * width) / 8;
        }

        const Mxy = (w_u * L_short * L_short) / 24;

        slabData[slab.id] = {
          distribution: '2-way',
          Mx_pos, Mx_neg: Mx_pos * 1.2,
          My_pos, My_neg: My_pos * 1.2,
          Mxy,
          w_u, Lx: width, Ly: height
        };'''
new_2way_mom = '''        let Mx_pos_dl = 0, My_pos_dl = 0;
        let Mx_pos_ll = 0, My_pos_ll = 0;
        if (width < height) {
           Mx_pos_dl = (w_dl * r_s * width * width) / 8;
           My_pos_dl = (w_dl * r_l * height * height) / 8;
           Mx_pos_ll = (w_ll * r_s * width * width) / 8;
           My_pos_ll = (w_ll * r_l * height * height) / 8;
        } else {
           My_pos_dl = (w_dl * r_s * height * height) / 8;
           Mx_pos_dl = (w_dl * r_l * width * width) / 8;
           My_pos_ll = (w_ll * r_s * height * height) / 8;
           Mx_pos_ll = (w_ll * r_l * width * width) / 8;
        }

        slabData[slab.id] = {
          distribution: '2-way',
          Mx_pos_dl, Mx_neg_dl: Mx_pos_dl * 1.2,
          My_pos_dl, My_neg_dl: My_pos_dl * 1.2,
          Mx_pos_ll, Mx_neg_ll: Mx_pos_ll * 1.2,
          My_pos_ll, My_neg_ll: My_pos_ll * 1.2,
          w_dl, w_ll, Lx: width, Ly: height
        };'''
content = content.replace(old_2way_mom, new_2way_mom)

with open('utils/math.ts', 'w', encoding='utf-8') as f:
    f.write(content)
print("Rewrite step 3 done.")

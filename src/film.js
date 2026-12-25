// Shared film response, so that the garden and the beach read as one picture on both sides of the gate.
export const filmGLSL=`
// AgX-like curve (Troy Sobotka, approximation by Benjamin Wrensch, MIT): soft highlights, no hue shift.
vec3 agx(vec3 c){c=mat3(.842479,.0423282,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*c;c=clamp((log2(max(c,1e-6))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;return 15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;}
vec3 eotf(vec3 c){return mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980435,-.0990297,-.0989612,1.15107)*c;}
// Then a little contrast, with barely cooler shadows against the warm sun.
vec3 film(vec3 c){c=pow(max(agx(c),0.),vec3(1.17));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.13;c=mix(c*vec3(.985,.995,1.015),c*vec3(1.03,1.005,.955),smoothstep(.12,.62,l));return clamp(eotf(c),0.,1.);}
`;

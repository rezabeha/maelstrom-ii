// Maelstrom — oscillator bank and two-pole state variable filter for the score.
// Build from the project root with g++ -O3 -shared -fPIC source/osc.cpp -o /tmp/osc.so
#include <cmath>
#include <algorithm>
using namespace std;
constexpr double sr=48000, pi=M_PI;
double blep(double p, double d) {
    if(p<d){p/=d;return (p+p-p*p)-1;}
    if(p>1-d){p=(p-1)/d;return (p*p+p+p)+1;}
    return 0;
}
double saw(double p,double d) {return 2*p-1-blep(p,d);}
struct Filter {
    double s1=0,s2=0;
    double tick(double x,double cut,double q) {
        const double g=tan(pi*cut/sr), k=1/q, a=1/(1+g*(g+k));
        double v1=a*(s1+g*(x-s2)),v2=s2+g*v1;
        s1=2*v1-s1; s2=2*v2-s2; return v2;
    }
};
extern "C" void voice(float* out,int count,int patch,double hz,double gate,double seed,
                      double cents,double base,double bright,double res,double bend) {
    double p=seed,pb=fmod(seed*1.13+.23,1.),sub=.1, att=.005, rel=.045, dc=.13, sustain=.65,ratio=exp2(cents/1200.);
    Filter vcf,f2;
    switch(patch) {
        case 0: att=.0035;rel=.024;dc=.061;sustain=.77;break; // bass
        case 1: att=.065;rel=.32;dc=.40;sustain=.73;break;   // string pad
        case 2: att=.004;rel=.065;dc=.115;sustain=.66;break; // lead
        case 3: att=.002;rel=.048;dc=.044;sustain=.21;break; // pluck
        case 4: att=.001;rel=.013;dc=.035;sustain=.59;break; // SID pulse
        case 5: att=.003;rel=.082;dc=.062;sustain=.15;break; // stab
        case 6: att=.003;rel=.03;dc=.073;sustain=.55;break;  // acid
    }
    for(int i=0;i<count;i++) {
        double t=i/sr;
        double vibr=patch==2 ? .0045*sin(32*t)*min(1.,t*3.1):.00089*sin(10*t+seed*30.);
        double d=hz*ratio/sr*(1+vibr+bend*exp(-t/.014));
        double width=.40+.17*sin((patch==4?16.:5.7)*t+5*seed);
        double saw1=saw(p,d),saw2=saw(pb,d*1.0028);
        double shifted=p+width; if(shifted>=1) shifted-=1;
        double pulse=saw1-saw(shifted,d);
        double v=saw1;
        switch(patch) {
            case 0:v=.43*pulse+.81*saw1;break;
            case 1:v=.6*saw1+.4*saw2;break;
            case 2:v=.74*saw1+.26*pulse+.28*saw(sub,d*.5);break;
            case 3:v=.51*pulse+.64*saw1;break;
            case 4:v=pulse*.63;break;
            case 5:v=.74*saw1+.28*saw2;break;
            case 6:v=saw1+.27*pulse;break;
        }
        double slope=exp(-max(0.,t-att)/dc);
        double envelope=min(1.,t/att)*(sustain+(1-sustain)*slope)*exp(-max(0.,t-gate)*4.7/rel);
        double cutoff=min(16000.,base+bright*slope*(.42+.58*min(1.,t/att)));
        double vf=vcf.tick(v,cutoff,res);
        if(patch==0 || patch==6) vf=f2.tick(tanh(vf*1.65),min(16000.,cutoff*1.68),.72);
        if(patch==0) vf=.60*vf+.64*sin(p*2*pi);
        out[i]=vf*envelope*min(1.,(count-i)/100.);
        p+=d; if(p>=1) p-=1;
        pb+=d*1.0028;if(pb>=1) pb-=1;
        sub+=d*.5;if(sub>=1)sub-=1;
    }
}

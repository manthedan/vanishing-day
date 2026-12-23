import sys,os; sys.path[:0]=[os.environ['ROOT']+'/tools']; from stage1 import *; from paint import compare; compare(load(),'look/e.png',out='cmp.png')
a=cv2.imread('build/cmp.png'); w=a.shape[1]//3; cv2.imwrite('look/cmpd.jpg',np.vstack([a[:,w:2*w],a[:,2*w:]]))
